// Dependency-free reference policy. Offline only. Never import this module from an untrusted PR.
// All parameters except event text must come from trusted provider reads or a fixed policy.
const validSha = v => typeof v==='string' && /^[0-9a-f]{40}$/.test(v) && !/^0+$/.test(v)
export function capacity(sample, now, reserve = 20) {
  if (!Number.isFinite(reserve) || reserve<0 || reserve>100 || !Number.isFinite(now) || !Number.isFinite(sample?.at) ||
      sample.at > now || now - sample.at > 900000 || !sample.windows?.length ||
      !Array.isArray(sample.windows)) return 'unknown'
  // A known depleted window wins even if another provider window is incomplete.
  if (sample.windows.some(w => Number.isFinite(w?.remaining) && w.remaining>=0 &&
      w.remaining<=reserve && Number.isFinite(w.reset) && w.reset>now)) return 'reserve'
  if (Array.from(sample.windows).some(w => !Number.isFinite(w?.remaining) ||
    w.remaining < 0 || w.remaining > 100 || !Number.isFinite(w.reset) || w.reset <= now)) return 'unknown'
  return 'available'
}
// Only this entry point is for repository observations. It never returns a write plan.
// The hypothetical exercise below is intentionally private to this module.
export function route(policy, s) {
  const hold = reason => ({action:'hold',reason})
  if (!policy || policy.mode!=='observe' || policy.writeEnabled!==false ||
      policy.version!==1 || policy.corrections!==2 || policy.quotaMaxAgeMinutes!==15 ||
      policy.reserve!==20 || policy.prefix!=='pilot-' ||
      !Array.isArray(policy.implementers) || policy.implementers.length===0 ||
      !Array.from(policy.implementers).every(p=>['codex','claude'].includes(p))) return hold('policy')
  if (!s || s.repoId!==policy.repoId || !Number.isSafeInteger(s.repoId) || s.repoId<1 ||
      !Number.isSafeInteger(policy.ownerId) || policy.ownerId<1 || s.ownerId!==policy.ownerId ||
      s.authorId!==policy.ownerId || s.authorLogin!==policy.owner || policy.private!==false ||
      typeof policy.repo!=='string'|| !/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(policy.repo) ||
      policy.repo.split('/')[0]!==policy.owner || policy.base!=='main' ||
      s.repo!==policy.repo || s.owner!==policy.owner || s.private!==policy.private ||
      typeof policy.private!=='boolean'||s.base!==policy.base || !validSha(s.baseSHA) ||
      s.open!==true || s.active!==false || s.kind!=='pr' || s.draft!==true ||
      s.number!==1 || s.title!=='Pilot independent handoff checks in read-only mode' ||
      s.sourceId!==s.repoId || s.destId!==s.repoId || s.branch!=='codex/pilot-1' ||
      s.author!=='codex' || s.previousHead!==s.head || s.previousBase!==s.baseSHA ||
      !validSha(s.head) || s.head===s.baseSHA) return hold('scope')
  const expected=['AGENTS.md','CLAUDE.md','REVIEW.md','.github/handoff.json',
    ...['DECISIONS','HANDOFF','ISSUE','PULL_REQUEST','RESEARCH'].map(n=>'docs/agent-handoff/'+n+'.md'),
    'tools/handoff/route.mjs','tools/handoff/route.test.mjs']
  if(!Array.isArray(s.paths)||s.paths.length!==expected.length||
      !expected.every(path=>s.paths.includes(path))) return hold('paths')
  return {action:'observe',key:[s.repoId,s.number,s.baseSHA,s.head].join('/'),
    checks:['success','pending','failure','skipped','absent'].includes(s.ci)?s.ci:'unknown'}
}

// This separate sandbox accepts only the fixed example namespace. Simulated decisions
// are never executable dispatches, even when a fixture says its guard is available.
export function simulate(policy,s) {
  if(policy?.repoId!==123 || policy.repo!=='example/research' || policy.owner!=='owner' ||
     policy.mode!=='simulation' || policy.writeEnabled!==false || !s) return {action:'hold',reason:'fixture-only'}
  return decide(policy,s)
}
function decide(policy, s) {
  const no = reason => ({ action: 'hold', reason })
  if (!['issue','pr'].includes(s.kind) || !Number.isSafeInteger(policy.repoId) || !policy.owner ||
      s.repoId !== policy.repoId || s.repo !== policy.repo ||
      typeof policy.private !== 'boolean' || s.private !== policy.private ||
      s.owner !== policy.owner || s.open !== true || s.base !== policy.base ||
      !Number.isSafeInteger(s.number) || s.number < 1 || !validSha(s.baseSHA) ||
      !Number.isFinite(s.now) || !Number.isFinite(s.changedAt) || s.changedAt > s.now ||
      s.active !== false || !Array.isArray(s.handled)) return no('scope')
  if (s.recovery && s.now-s.changedAt < 1200000) return no('settling')
  if (s.kind==='pr') {
    const prefix=s.author+'/'+policy.prefix
    if(s.sourceId!==policy.repoId || s.destId!==policy.repoId || !validSha(s.head) ||
        s.previousHead!==s.head || s.previousBase!==s.baseSHA ||
        !['claude','codex'].includes(s.author) || typeof s.branch!=='string' ||
        !Number.isSafeInteger(s.issueNumber) || s.issueNumber<1 || s.branch!==prefix+s.issueNumber || !s.branch.startsWith(prefix) || !/^[1-9][0-9]*$/.test(s.branch.slice(prefix.length))) return no('revision')
  }
  if (s.recovery && s.failure) {
    const key=[s.repoId,s.number,s.head||s.baseSHA,s.rounds,s.failure].join('/')
    if (s.handled.includes(key)) return no('notified')
    if (s.checkedOutcome!==true) return no('verify-outcome')
    if (s.delivered===true) return no('already-delivered')
    if (s.failure==='read' && s.attempt===0) return {action:'retry-read',key}
    if (s.failure==='stalled' && s.now-s.changedAt<7200000) return no('waiting')
    return {action:'private-alert',key}
  }
  const room=p=>capacity(s.usage?.[p],s.now,policy.reserve)
  if (s.kind==='issue') {
    if (s.authorizedByOwner!==true || s.branchExists !== false || s.prExists !== false || s.optedIn !== true || s.risk!=='low' ||
        !['docs','offline-test'].includes(s.scope) || s.now-s.changedAt<1200000) return no('dispatch')
    const eligible=policy.implementers.filter(p=>room(p)==='available')
    const provider=eligible[0]
    if (!provider) return no('quota')
    return {action:'plan-draft',provider,branch:provider+'/'+policy.prefix+s.number,expectedBase:s.baseSHA}
  }
  const other=s.author==='codex'?'claude':'codex'
  if (s.ci!=='success') return no('unverified-ci')
  if (!s.review) {
    if(s.handled.includes(['review',s.repoId,s.number,s.baseSHA,s.head].join('/'))) return no('reviewed')
    return room(other)==='available'?{action:'request-independent-review',provider:other,sha:s.head}:no('review-capacity')
  }
  const r=s.review
  // An independently authenticated run receipt is an adapter prerequisite. Never parse it out of a comment.
  if (s.author===r.provider || s.conflictingAttribution!==false || !s.receipt || s.receipt.provider!==other || s.receipt.repoId!==s.repoId ||
      s.receipt.pr!==s.number || s.receipt.baseSHA!==s.baseSHA || s.receipt.sha!==s.head || s.receipt.reviewId!==r.id ||
      s.receipt.verified!==true || !Number.isSafeInteger(r.id) || r.id<=0 ||
      r.sha!==s.head || r.account!==policy.owner || r.state!=='COMMENTED' || r.provider!==other)
    return no('provenance')
  if (s.handled.includes('review-id/'+r.id)) return no('duplicate')
  if (r.verdict==='CHECKED') return {action:'record-evidence',sha:s.head}
  if (r.verdict!=='FOLLOW-UP'||s.defectVerified!==true || !Number.isInteger(s.rounds) || s.rounds<0) return no('evidence')
  if (s.rounds>=2) {
    const key=[s.repoId,s.number,s.baseSHA,s.head,'round-limit'].join('/')
    return s.handled.includes(key) ? no('notified') : {action:'private-alert',key}
  }
  if (room(s.author)!=='available'||s.risk!=='low'||!['docs','offline-test'].includes(s.scope)||s.guardedWrite!==true) return no('guard')
  return {action:'plan-correction',provider:s.author,expectedHead:s.head,expectedBase:s.baseSHA,
          review:r.id,round:s.rounds+1}
}
export function ready(e) {
  return e?.ci==='success' && e.repeatable===true && e.functional===true &&
    (e.type==='workbook' ? e.nativeRecalc===true && e.nativeVisual===true :
      e.type==='site' && e.desktop===true && e.mobile===true)
}
