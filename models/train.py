"""Out-of-time FHFA panel, descriptive price regimes and optional auxiliary experiments."""
import argparse
import hashlib
import json
import os
from pathlib import Path
for key in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[key] = "1"
import warnings
import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn import metrics as m
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN
from sklearn.decomposition import PCA
from sklearn.linear_model import Ridge, Lasso, ElasticNet, LinearRegression, LogisticRegression
from sklearn.mixture import GaussianMixture
from sklearn.tree import DecisionTreeRegressor, DecisionTreeClassifier
from sklearn.ensemble import (RandomForestRegressor, RandomForestClassifier,
                              HistGradientBoostingRegressor, HistGradientBoostingClassifier)
from sklearn.neighbors import KNeighborsRegressor
from sklearn.preprocessing import StandardScaler
from xgboost import XGBRegressor, DMatrix
from lightgbm import LGBMRegressor
from series import SERIES

BASE = Path(__file__).resolve().parent.parent
N = len(SERIES)
CITIES = list(SERIES)
FEATURES = ['1 yr growth', '3 yr CAGR', 'Last quarter', '3 yr volatility', 'Below peak', 'Prior growth', '5 yr CAGR']
SEED = 357
def clean(x):
    if isinstance(x, dict):
        return {str(k): clean(v) for k,v in x.items()}
    if isinstance(x, (list, tuple, np.ndarray)):
        return [clean(e) for e in x]
    if isinstance(x, (np.integer,int)):
        return int(x)
    if isinstance(x, (np.floating,float)):
        assert np.isfinite(x)
        return round(float(x),5)
    return x

def read(f):
    raw = pd.read_csv(f, names=['area','id','year','quarter','hpi','se'], encoding='latin1',na_values=['-'])
    raw = raw[raw.id.isin(SERIES.values())].copy()
    if not raw.quarter.between(1,4).all():
        raise ValueError("Bad quarter")
    raw['period']=raw.year*4+raw.quarter
    h=raw.pivot(index='period',columns='id',values='hpi')[list(SERIES.values())]
    end=int((h.index.max()-3)//4)
    h=h.reindex(range(1984*4+3,end*4+4))
    if end<2026 or h.isna().any().any() or (h<=0).any().any():
        raise ValueError("Stale, incomplete or invalid FHFA panel. Preserve prior release.")
    return h,end

def frame(h, y):
    q=y*4+3
    h=h.loc[q-20:q].to_numpy(float)
    change=lambda n: 100*((h[-1]/h[-1-n])**(4/n)-1)
    annual=100*(h[4:]/h[:-4]-1)
    return np.array([change(4),change(12),100*(h[-1]/h[-2]-1),
                     annual[-12:].std(axis=0),100*(h[-1]/h.max(axis=0)-1),annual[-5],change(20)]).T

def features(h,end):
    X=np.array([frame(h,y-1) for y in range(1990,end+1)])
    Y=np.array([frame(h,y)[:,0] for y in range(1990,end+1)])
    return X,Y

def panel(X,Y):
    # Balanced two-way within transformation, annual score totals with a lag-3 Bartlett kernel.
    def within(v):
        return v-v.mean(axis=1,keepdims=True)-v.mean(axis=0,keepdims=True)+v.mean(axis=(0,1))
    xx=within(X).reshape(-1,X.shape[-1])
    yy=within(Y).ravel()
    beta=np.linalg.lstsq(xx,yy,rcond=None)[0]
    err=yy-xx@beta
    z=(xx*err[:,None]).reshape(*Y.shape,-1).sum(axis=1)
    s=z.T@z
    for lag in range(1,4):
        t=z[:-lag].T@z[lag:]
        s+=(1-lag/4)*(t+t.T)
    inv=np.linalg.inv(xx.T@xx)
    return dict(beta=beta,se=np.sqrt(np.diag(inv@s@inv.T)),r2=1-err@err/(yy@yy))

def segmentation(h,end):
    x=frame(h,end)
    # Six price dynamics, no yield inputs or outcome labels.
    use=[0,1,2,3,4,6]
    st=StandardScaler().fit(x[:,use])
    z=st.transform(x[:,use])
    pca=PCA(n_components=2).fit(z)
    points=pca.transform(z)
    runs=[]; trials={}
    rng=np.random.default_rng(SEED)
    for k in range(2,8):
        fit=KMeans(k,n_init=30,random_state=SEED).fit(z)
        labels=fit.labels_
        boot=[]
        for i in range(40):
            b=rng.choice(z,size=N,replace=True)
            pred=KMeans(k,n_init=6,random_state=i).fit(b).predict(z)
            boot.append(m.adjusted_rand_score(labels,pred))
        s=m.silhouette_score(z,labels)
        runs.append(dict(k=k,s=s,db=m.davies_bouldin_score(z,labels),ch=m.calinski_harabasz_score(z,labels),
                         inertia=fit.inertia_,ari=np.mean(boot),minimum=np.bincount(labels).min()))
        trials[k]=fit
    valid=[r for r in runs if r['minimum']>=4] or runs[:1]
    k=max(valid,key=lambda r:r['s']+.3*r['ari'])['k']
    fit=trials[k]
    comp=[]
    for name,est in [('Ward',AgglomerativeClustering(n_clusters=k)),
                     ('Gaussian mixture',GaussianMixture(k,n_init=10,covariance_type='diag',random_state=SEED)),
                     ('DBSCAN',DBSCAN(eps=1.35,min_samples=4))]:
        y=est.fit_predict(z)
        valid=y>=0
        count=len(set(y[valid]))
        comp.append(dict(name=name,groups=count,noise=sum(~valid),ari=m.adjusted_rand_score(fit.labels_,y),
                         s=m.silhouette_score(z[valid],y[valid]) if 1<count<sum(valid) else None))
    # Stable numbers sorted from fastest to slowest growth.
    order=np.argsort(-fit.cluster_centers_[:,0])
    remap={c:i+1 for i,c in enumerate(order)}
    assignment=lambda a: {n:remap[v] for n,v in zip(CITIES,fit.predict(a))}
    years=[2000,2005,2010,2015,2020,end]
    history={y:assignment(st.transform(frame(h,y)[:,use])) for y in years}
    groups=history[end]
    names={}; stats={}
    for i,c in enumerate(order):
        f=x[fit.labels_==c]
        a=f.mean(axis=0)
        direction='Falling' if a[0]<0 else 'Rising'
        pace='faster' if a[0]>a[1] else 'slower'
        names[i+1]=f'{direction} {abs(a[0]):.1f}% · {pace} than trend' if direction=='Rising' else f'Falling {abs(a[0]):.1f}% · {len(f)} markets'
        stats[i+1]=[len(f),*a]
    dist=np.linalg.norm(z[:,None,:]-z[None,:,:],axis=-1)
    near={name:[[CITIES[j],dist[i,j]] for j in dist[i].argsort()[1:6]] for i,name in enumerate(CITIES)}
    return dict(groups=groups,names=names,stats=stats,near=near,history=history,variance=pca.explained_variance_ratio_,
                points=dict(zip(CITIES,points)),diagnostics=runs,comparison=comp,k=k)

def scores(real,pred):
    real=np.asarray(real)
    pred=np.asarray(pred)
    mae=m.mean_absolute_error(real.ravel(),pred.ravel())
    ss=(np.abs(real)>=1)
    rho=[spearmanr(a,b).statistic for a,b in zip(real,pred) if np.ptp(b)>1e-7 and np.ptp(a)>0]
    return dict(mae=mae,rmse=m.root_mean_squared_error(real.ravel(),pred.ravel()),r2=m.r2_score(real.ravel(),pred.ravel()),
                rank=np.mean(rho) if rho else None,mape=100*np.median(abs((real[ss]-pred[ss])/real[ss])),
                annual=np.abs(real-pred).mean(axis=1))

def cls_scores(y,p):
    y=np.ravel(y)
    p=np.clip(np.ravel(p),1e-6,1-1e-6)
    bins=[]
    for a in np.arange(0,1,.2):
        take=(p>=a)&(p<a+.2)
        if take.any(): bins.append([p[take].mean(),y[take].mean(),sum(take)])
    return dict(auc=m.roc_auc_score(y,p),ap=m.average_precision_score(y,p),brier=m.brier_score_loss(y,p),
                log=m.log_loss(y,p),precision=m.precision_score(y,p>=.5,zero_division=0),
                recall=m.recall_score(y,p>=.5,zero_division=0),matrix=m.confusion_matrix(y,p>=.5).ravel(),
                bins=bins)

def new_models():
    d={'OLS':LinearRegression(), 'Ridge':Ridge(10),'Lasso':Lasso(.05),'Elastic Net':ElasticNet(.05),
       'Tree':DecisionTreeRegressor(max_depth=3,min_samples_leaf=40,random_state=SEED),
       'Random forest':RandomForestRegressor(n_estimators=70,min_samples_leaf=14,max_features=.8,random_state=SEED,n_jobs=1),
       'HistGradientBoosting':HistGradientBoostingRegressor(max_iter=65,max_leaf_nodes=8,learning_rate=.06,random_state=SEED),
       'XGBoost':XGBRegressor(n_estimators=55,max_depth=3,learning_rate=.07,random_state=SEED,n_jobs=1),
       'LightGBM':LGBMRegressor(n_estimators=55,num_leaves=8,learning_rate=.07,random_state=SEED,n_jobs=1,verbosity=-1)}
    try:
        from catboost import CatBoostRegressor
        d['CatBoost']=CatBoostRegressor(iterations=60,depth=4,random_seed=SEED,thread_count=1,verbose=False,allow_writing_files=False)
    except ImportError:
        pass
    for k in [10,30,60]:
        d[f'KNN {k}']=KNeighborsRegressor(n_neighbors=k)
    return d

def walk(X,Y,end):
    results={}; classification={}; gt=[]; widths=[]; coverage=[]
    imp=[]; shap=[]; inter=[]
    regions=np.array([n[-2:] in ['CA','FL','NY','OH','TX'] for n in CITIES])
    yy=[]; geo={}; rng=np.random.default_rng(SEED)
    warnings.filterwarnings('ignore',message='X does not have valid feature names.*')
    for j in range(16,len(Y)):
        # September Y-1 is last feature. Final training outcome is September Y-2.
        x=X[:j-1].reshape(-1,X.shape[-1]);y=Y[:j-1].ravel()
        target=Y[j]; gt.append(target); tt=X[j]
        sc=StandardScaler().fit(x)
        u,v=sc.transform(x),sc.transform(tt)
        p={'No change':np.zeros(N),'Annual persistence':tt[:,0],'3 yr trend':tt[:,1],
           'Local history':Y[:j-1].mean(axis=0),'Trailing mean':Y[j-6:j-1].mean(axis=0)}
        # Smoothing and small pooled autoregressions use feature vintages only.
        smoothed=X[0,:,0].copy()
        for t in range(1,j+1):
            smoothed=0.4*X[t,:,0]+.6*smoothed
        p['Exponential smoothing']=smoothed
        p['AR(2) pooled']=LinearRegression().fit(x[:,[0,5]],y).predict(tt[:,[0,5]])
        # Seven-series pooled VAR(1) in transformed states. Report the growth component.
        vn=X[1:j].reshape(-1,X.shape[-1])
        p['VAR ridge']=Ridge(5).fit(u,vn).predict(v)[:,0]
        reg=new_models()
        for name,model in reg.items():
            model.fit(u,y)
            p[name]=model.predict(v)
        p['Equal blend']=np.mean([p[n] for n in ['Ridge','Random forest','XGBoost']],axis=0)
        for name,pred in p.items():
            results.setdefault(name,[]).append(pred)
        m0=reg['XGBoost']
        booster=m0.get_booster()
        dm=DMatrix(v)
        contrib=booster.predict(dm,pred_contribs=True)
        assert np.max(np.abs(contrib.sum(axis=1)-p['XGBoost']))<.0001
        shap.append(abs(contrib[:,:-1]).mean(axis=0))
        inter.append(np.abs(booster.predict(dm,pred_interactions=True)[:,:-1,:-1]).mean(axis=0))
        row=[]
        for f in range(x.shape[-1]):
            w=v.copy()
            errors=[]
            for _ in range(12):
                w[:,f]=rng.permutation(v[:,f])
                errors.append(abs(target-m0.predict(w)).mean())
            row.append(np.mean(errors)-abs(target-p['XGBoost']).mean())
        imp.append(row)
        cf={'Logistic':LogisticRegression(max_iter=1500),
            'Tree':DecisionTreeClassifier(max_depth=3,min_samples_leaf=40,random_state=SEED),
            'Random forest':RandomForestClassifier(n_estimators=60,min_samples_leaf=16,random_state=SEED,n_jobs=1),
            'HistGradientBoosting':HistGradientBoostingClassifier(max_iter=55,max_leaf_nodes=6,learning_rate=.06,random_state=SEED)}
        for name,est in cf.items():
            est.fit(u,y<0)
            classification.setdefault(name,[]).append(est.predict_proba(v)[:,1])
        classification.setdefault('Training frequency',[]).append(np.repeat((y<0).mean(),N))
        bounds=[]
        for q in [.1,.9]:
            b=HistGradientBoostingRegressor(loss='quantile',quantile=q,max_iter=60,max_leaf_nodes=6,random_state=SEED)
            bounds.append(b.fit(u,y).predict(v))
        lo,hi=np.sort(bounds,axis=0)
        coverage.append(np.mean((target>=lo)&(target<=hi))); widths.append(np.mean(hi-lo))
        # Rolling ten-year comparison excludes all data for five primary-city states.
        xr=X[j-11:j-1,~regions].reshape(-1,X.shape[-1])
        yr=Y[j-11:j-1,~regions].ravel()
        s=StandardScaler().fit(xr)
        yy.append(target[regions])
        for name,est in [('Ridge',Ridge(10)),('Random forest',RandomForestRegressor(n_estimators=70,min_samples_leaf=14,max_features=.8,random_state=SEED,n_jobs=1)),
                         ('XGBoost',XGBRegressor(n_estimators=55,max_depth=3,learning_rate=.07,random_state=SEED,n_jobs=1))]:
            geo.setdefault(name,[]).append(est.fit(s.transform(xr),yr).predict(s.transform(tt[regions])))
        geo.setdefault('Annual persistence',[]).append(tt[regions,0])
        geo.setdefault('Equal blend',[]).append(np.mean([geo[q][-1] for q in ['Ridge','Random forest','XGBoost']],axis=0))
    matrix=np.mean(inter,axis=0)
    np.fill_diagonal(matrix,0)
    a,b=np.unravel_index(matrix.argmax(),matrix.shape)
    # Marginal response and local differences at final fold, historical XGBoost only.
    profiles=[]
    for aidx in range(x.shape[1]):
        cuts=np.unique(np.quantile(u[:,aidx],np.linspace(0,1,11)))
        bins=np.clip(np.searchsorted(cuts[1:],u[:,aidx]),0,len(cuts)-2)
        increments=[]; means=[]
        for l,(low,high) in enumerate(zip(cuts,cuts[1:])):
            subset=u[bins==l].copy()
            if len(subset):
                subset[:,aidx]=low
                left=m0.predict(subset)
                subset[:,aidx]=high
                increments.append(float((m0.predict(subset)-left).mean()))
            else: increments.append(0)
            trial=u.copy()
            trial[:,aidx]=(low+high)*.5
            means.append(float(m0.predict(trial).mean()))
        effects=np.cumsum(increments)-.5*np.array(increments)
        effects-=np.average(effects[bins])
        grid=(cuts[1:]+cuts[:-1])*.5*sc.scale_[aidx]+sc.mean_[aidx]
        profiles.append(list(zip(grid,means,effects)))
    tree=DecisionTreeRegressor(max_depth=2,min_samples_leaf=40,random_state=SEED).fit(x,y)
    def branch(i):
        node=tree.tree_
        k=node.feature[i]
        if k<0:
            return {"value":node.value[i].item(),"n":node.n_node_samples[i]}
        return {"f":FEATURES[k],"cut":node.threshold[i],"left":branch(node.children_left[i]),"right":branch(node.children_right[i])}
    return dict(profiles=profiles,models={n:scores(gt,p) for n,p in results.items()},
                geo={n:scores(yy,p) for n,p in geo.items()},geoN=regions.sum(),
                classification={n:cls_scores(np.array(gt)<0,p) for n,p in classification.items()},
                n=np.size(gt), negatives=(np.array(gt)<0).sum(), coverage=np.mean(coverage),width=np.mean(widths),
                panel=panel(X,Y), features=FEATURES, start=2006, end=end,
                attribution={n:[*contrib[i],p['XGBoost'][i],target[i]] for i,n in enumerate(CITIES)},
                permutation=np.mean(imp,axis=0),shap=np.mean(shap,axis=0),
                pair=[FEATURES[a],FEATURES[b],matrix[a,b]],odds=np.exp(cf['Logistic'].coef_.ravel()),
                tree=branch(0))


def analogues(X,Y):
    # Most recent held-out origin. Candidate outcomes end two or more years before the target.
    sc=StandardScaler().fit(X[:-2].reshape(-1,X.shape[-1]))
    lib=sc.transform(X[:-2].reshape(-1,X.shape[-1]))
    output={}
    for city,x in zip(CITIES,sc.transform(X[-1])):
        d=np.linalg.norm(lib-x,axis=1)
        output[city]=[[CITIES[i%N],1990+i//N,d[i],Y[i//N,i%N]] for i in d.argsort()[:10]]
    return output

def auxiliary(legacy):
    if legacy is None:
        return {}
    by_name={c['n']:c for c in json.loads(legacy.read_text())['cities']}
    out={}
    for name,col,origin,first in [('Q4 building price change','p',2012,2020),
                                  ('Rent growth','r',2015,2022),
                                  ('Vacancy level','v',2005,2016)]:
        # Exclude Birmingham short ZORI record. Observed only; no pre-coverage rows.
        frame=np.array([by_name[n][col][origin-2000:26] for n in CITIES if col!='r' or by_name[n]['sy']<=origin]).T
        if col!='v':
            assert frame.min()>0
            frame=100*(frame[1:]/frame[:-1]-1)
            origin+=1
        dat=np.stack([frame[2:-1],frame[1:-2],frame[:-3]],axis=2)
        y=frame[3:]; ys=origin+3; preds={}
        for j in range(first-ys,len(y)):
            # Assume y-2 published for y, y-1 not yet available
            xfit=dat[:j-2].reshape(-1,3)
            yfit=y[1:j-1].ravel()
            # Re-align training and evaluation to identical two-year origin gap
            assert len(xfit)==len(yfit) and j>=3
            xnew=dat[j-1]
            s=StandardScaler().fit(xfit)
            r=Ridge(10).fit(s.transform(xfit),yfit)
            forest=RandomForestRegressor(n_estimators=55,min_samples_leaf=12,n_jobs=1,random_state=SEED).fit(xfit,yfit)
            for key,values in [('Persistence',xnew[:,0]),('Ridge',r.predict(s.transform(xnew))),
                               ('Forest',forest.predict(xnew))]:
                preds.setdefault(key,[]).append(values)
        out[name]=dict(first=first,n=frame.shape[1],models={k:scores(y[first-ys:],v)['mae'] for k,v in preds.items()})
    return out

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--hpi',type=Path,required=True)
    parser.add_argument('--legacy',type=Path)
    parser.add_argument('--keep-aux',action='store_true',help='Retain previously validated 2025 auxiliary scores')
    parser.add_argument('--release-guard',action='store_true',help='Check for material metric drift before replacing a release')
    parser.add_argument('--out',type=Path,default=BASE/'site/data/lab.js')
    args=parser.parse_args()
    h,end=read(args.hpi)
    X,Y=features(h,end)
    result=walk(X,Y,end)
    result.update(segmentation(h,end))
    result.update(analogues=analogues(X,Y),aux=auxiliary(args.legacy),sha=hashlib.sha256(args.hpi.read_bytes()).hexdigest())
    data=clean(result)
    if args.out.exists() and (args.keep_aux or args.release_guard):
        prior=json.loads(args.out.read_text(encoding='utf-8').split('=',1)[1].strip()[:-1])
        if args.keep_aux and args.legacy is None:
            data['aux']=prior['aux']
        if args.release_guard:
            drift=data['models']['Equal blend']['mae']/prior['models']['Equal blend']['mae']-1
            coverage_shift=abs(data['coverage']-prior['coverage'])
            if data['end']<prior['end'] or abs(drift)>.2 or coverage_shift>.1:
                raise ValueError('Stale year, >20% change in blend MAE, or >10pp coverage shift. Review before release.')
    payload='window.LabData='+json.dumps(data,ensure_ascii=True,separators=(',',':'),allow_nan=False)+';\n'
    temp_path=args.out.with_suffix('.tmp')
    temp_path.write_text(payload,encoding='utf-8')
    temp_path.replace(args.out)
    print('Lab',data['n'],'predictions per method',len(data['models']),'regressors',data['k'],'clusters')
    print({k:v['mae'] for k,v in data['models'].items()})
    print(data['aux'])
    print(data['diagnostics'])
if __name__=='__main__':
    main()

