# Building due diligence

[Open the Pittsburgh example](https://kejjeh.github.io/real-estate-intelligence/#diligence/28/owner) · [Engine](../site/diligence.js) · [Checks](../tests/diligence.cjs)

[Updated cash tests, bill reconciliation and early exits](window-audit.md) · Management and scheduled replacement default to zero. Enter them separately from other costs. The alternate sale occurs after month 24. The cases below describe the default ten-year hold.

## Before interpreting any result

Start with a whole 2–4 unit building. The example values are screening inputs. The 53-study sample uses Finance defaults. Other metros use Parcel defaults, including broad proxies where local evidence is thin. A selected area can supply an indicative price and rent. A new imported area replaces that metro’s draft. Reloading clears manual edits. A share link omits those edits.

1. Verify the legal dwelling count, permitted occupancy, leases, collections, utility responsibilities, deposit records and actual vacant units. Compare similar units within the same neighborhood. Put contract rent into each unit and all owner-paid recurring expenses outside the lease into shared bills. Unit 1 is the unit the owners would share. Set the alternative housing cost independently.
2. Get an inspection and written scope. Separate initial repairs from ongoing upkeep, scheduled replacements, turnover and the unplanned year-two event. Enter each item once. The default repair scope is zero pending evidence. Review [EPA lead guidance](https://www.epa.gov/lead/renovation-repair-and-painting-rrp-program-consumers) and [asbestos precautions](https://www.epa.gov/asbestos/protect-your-family-exposures-asbestos) before disturbing older materials.
3. Replace the tax and insurance illustrations with annual, address-specific figures for each occupancy strategy. Check post-transfer assessment, exemptions, pending appeals, every taxing jurisdiction, rehabilitation coverage, replacement cost, exclusions, deductibles, flood exposure and landlord liability. The engine cannot bind coverage or determine tax liability.
4. Obtain a written [Loan Estimate](https://www.consumerfinance.gov/ask-cfpb/what-is-a-loan-estimate-en-1995/) for each strategy and compare expected cash to close. Verify [county and unit financing limits](https://entp.hud.gov/idapp/html/hicostlook.cfm) and have the lender confirm occupancy, reserves, permitted use, property condition, income, co-borrower status and renovation timing. A vacant construction period can affect eligibility.
5. Review personal liquidity, carrying costs, risk of a partner leaving or defaulting and a written ownership and exit agreement with independent professionals before committing funds. No personal balances or income enter this model.

Evidence confirmations are manual, expire in the display after 90 days when re-evaluated, and clear on numerical edits. This window is a judgment rule. Obtain updated estimates sooner if terms or market conditions change. Any financial commitment needs independent checks, even if all boxes have been marked.

## Calculations

Both paths use two equal owners and a ten-year hold. Each month uses end-of-month cash flow. Inputs and outputs are nominal dollars before income and capital-gains taxes. Costs, loan and limits are for the entire building unless labeled per owner.

- Live-in buyers share unit 1. Only units 2 through N generate tenant cash. Avoided housing cost contributes to the economic comparison after the building reopens. Renting all units compares equivalent housing on both sides so it contributes no housing savings.
- Closing cash = price × (down-payment fraction + buying-cost fraction) + adjusted initial work. Count purchase points once in buying costs. Assume cash-funded repairs at closing without added resale value. The comparison fund begins with identical cash.
- Fixed 360-month payments amortize principal monthly. FHA uses 3.5% down, financing 1.75% of base principal as an upfront premium. The model approximates monthly mortgage insurance using outstanding principal before financed premiums, with annual rates of 0.55% through an initial base of $726,200 and 0.75% above it. The larger-loan threshold sets premium pricing. County loan limits are a separate test. The investor loan assumes 25% down and zero mortgage insurance. Neither path refinances.
- For 3–4 units compare estimated first-month principal, interest, mortgage insurance, taxes and property insurance against appraised monthly rent for all units reduced by the greater of 25% or the appraiser’s vacancy and maintenance fraction. Confirm the lender’s exact calculation. This flag checks the entered price in the planning case. See [HUD Handbook 4000.1, II.A.1, three- to four-unit properties](https://www.hud.gov/sites/default/files/Housing/documents/40001-hsgh-Update-18.pdf) and [Mortgagee Letter 2023-05](https://www.hud.gov/sites/dfiles/OCHCO/documents/2023-05hsgml.pdf).
- Tax and premium inputs are separate annual dollar amounts. The initial tax illustration multiplies the starting price by the metro proxy rate. It stays fixed when editing price or solving thresholds. Recurring upkeep begins at the greater of $3,000 or 1.5% of starting price, with shared bills at 0.3% per year. These are editable spending estimates. Annual taxes, upkeep and bills grow at 3%, insurance at 4%. Income and housing savings grow at 3% outside the severe case.
- Both rent and avoided housing vanish during the specified downtime. Afterwards, vacancy applies to tenant income only. Expenses continue throughout. Monthly differences include vacancy-adjusted rent, housing savings, servicing, recurring expenses and the modeled shock. Whichever path spends less invests the difference at the monthly equivalent of the fund return, with distributions reinvested. No leverage on the fund.
- At month 120, subtract selling costs and remaining debt from sale value, add invested owner savings, subtract the renter portfolio and divide by two. A positive difference favors the property under those inputs. The modeled reserve draw is the largest cumulative cash shortfall from operations and debt above purchase cash, divided by two, excluding avoided rent. It assumes interim positive property cash is accessible. It is a separate liquidity diagnostic, not a funded reserve added to the comparison.

## Judgment scenarios

| Case | Work multiplier | Initial offline time | Annual property growth | Other changes |
|---|---:|---|---:|---|
| Favorable | 0.90 | One month less, floor zero | 3% | Base costs and rents |
| Planning | 1.15 | Entered months | 3% | Base costs and rents |
| Flat prices | 1.15 | Entered months | 0% | Base costs and rents |
| Severe | 1.50 | Three months more | −1% | Rent and housing savings fall 10% with no growth. Vacancy rises three percentage points. Taxes rise 15%, insurance and upkeep rise 25% above their planning levels. The additional shock hits month 24. |

The default one month offline, $15,000 shock, 8% fund return, 3% buying costs, 6% selling costs and the time paths above are assumptions. These scenarios carry no probability estimates. No scenario sets a floor on possible losses.

## What each threshold means

- **Price at parity** is the largest whole-dollar entry price between $1,000 and $100 million with a nonnegative ten-year gap. The search holds recurring dollar quotes, rent, scope and downtime fixed. This can be unrealistic far from the starting price. Reprice taxes, insurance, financing and other costs at any candidate offer. Eligibility flags and loan limits do not cap the mathematical result.
- **Repair bid limit** solves for the total scope before the case multiplier. Each dollar added to adjusted work at closing increases the benchmark’s final balance by one dollar compounded for ten years. A dash appears when zero work still trails the fund. Increasing scope can change actual downtime.
- **Severe rent threshold** uses the pre-shock monthly average required per leased unit at the entered price. The housing alternative is held fixed. Zero means parity is reached without tenant income. A dash indicates an infeasible solution. Rounding up avoids understating the model threshold.
- **Neither threshold is a valuation or recommended bid.** A missing result, thin rental evidence, uncertain insurance or omitted work calls for further review. The engine omits rental income taxes, depreciation and recapture, owner labor, management fees, transaction-specific concessions, unexpected special assessments, extra temporary housing costs and disputes.

## Verification

Run `node tests/diligence.cjs`. The suite compares aligned assumptions against the existing monthly model, reconciles an independent zero-interest loan and annuity formula, checks insurance and tax changes, confirms downtime and shock timing, checks FHA review flags, and brackets the price, rent and work thresholds across 387 metros, both occupancy strategies and all four scenarios. These tests address arithmetic and behavior. They cannot establish local source accuracy or future returns.

