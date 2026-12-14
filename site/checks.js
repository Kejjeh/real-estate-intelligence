/* The links below never interpolate information entered about a property. */
(function (scope) {
  'use strict';
  const nyRule = ['State assessment guidance', 'https://www.tax.ny.gov/pubs_and_bulls/orpts/legal_opinions/v10/60.htm'];
  const coverage = new Map([
    [28, {
      place: 'Allegheny County', state: 'Pennsylvania', ho3: '1,217', pdf: 112,
      advice: 'The county uses a 2012 base year. Check for pending appeals, including those a school district or municipality can bring. Request separate taxable values and millages for the county, municipality and school district. For each, multiply taxable value by mills and divide by 1,000.',
      links: [['Parcel and appeal history', 'https://realestate.alleghenycounty.us/Disclaimer'],
        ['Local millage tables', 'https://www.alleghenycountytreasurer.us/Real-Estate-Taxes/Millage-Rates'],
        ['Appeal guide (PDF)', 'https://www.alleghenycounty.us/files/assets/county/v/1/government/property-assessments-and-real-estate/documents/bpaar/bpaar-faqs.pdf']]
    }],
    [41, {
      place: 'City of Milwaukee', state: 'Wisconsin', ho3: '923', pdf: 134,
      advice: 'Look up both the assessment and the combined rate. They can move in opposite directions. Check which credits survive a change in occupancy and separate one-time special charges from the annual bill.',
      links: [['Assessment search', 'https://assessments.milwaukee.gov/'],
        ['Tax bill', 'https://city.milwaukee.gov/treasurer/Tax-Records'],
        ['Combined rate and assessment', 'https://city.milwaukee.gov/assessor/revaluation/whathappensif'],
        ['Valuation process', 'https://city.milwaukee.gov/assessor/revaluation/understandingyourassessment']]
    }],
    [35, {
      place: 'Cuyahoga County', state: 'Ohio', ho3: '1,116', pdf: 106,
      advice: 'Look up the assessed value, which is the tax base, and the full year of charges. The county reappraises every six years, updates at three years and values permitted improvements annually. Ask how the planned work and any expiring abatements affect the next bill.',
      links: [['MyPlace parcel search', 'https://myplace.cuyahogacounty.gov/'],
        ['Tax bill instructions', 'https://www.cuyahogacounty.gov/treasury/view-your-taxes'],
        ['County appraisal rules', 'https://cuyahogacounty.gov/fiscal-officer/departments/appraisal']]
    }],
    [54, {
      place: 'City of Rochester', state: 'New York', ho3: '1,801', pdf: 100,
      advice: 'Combine the city and school bill with the separate Monroe County bill. Citywide reassessments typically occur every four years. Major physical changes can trigger interim updates. New York restricts selective reassessment based solely on a sale.',
      links: [['City, school and county bills', 'https://www.cityofrochester.gov/departments/finance-department/property-data-assessment-sales-and-taxes'],
        ['Roll and reassessment cycle', 'https://www.cityofrochester.gov/departments/finance-department/bureau-assessment'], nyRule]
    }],
    [51, {
      place: 'City of Buffalo', state: 'New York', ho3: '1,801', pdf: 100,
      advice: 'Check the latest final roll under the annual review program. New York restricts selective reassessment based solely on a sale. Reconcile city and Erie County bills, confirm your exemption eligibility and count sewer charges once.',
      links: [['City tax and sewer records', 'https://www.buffalony.gov/187/Assessment-Taxation-Department'],
        ['County tax inquiry', 'https://www3.erie.gov/ecrpts/featured/pay-your-taxes'],
        ['Annual review', 'https://www.buffalony.gov/1808/Annual-Assessment'], nyRule]
    }]
  ]);
  const link = ([title, url]) => '<a target="_blank" rel="noopener noreferrer" href="' + url + '">' + title + '</a>';
  const links = list => list.map(link).join(' · ');
  function html(id) {
    const local = coverage.get(Number(id));
    return '<details class="panel"><summary>Verify taxes, insurance and site hazards</summary>' +
      '<p><strong>' + (local?.place || 'Confirm the taxing jurisdiction') + '</strong> · Match the street address and parcel ID to the actual taxing districts. A metro can cross local and state lines.</p>' +
      (local ? '<p>' + local.advice + '</p><p class="small">' + links(local.links) + '</p>' :
        '<p>Get the current assessment and a full year of tax bills from the local assessor and collectors. Ask which taxing bodies bill separately and when each reassesses. Local rules have not been verified here.</p>') +
      '<p><strong>After closing</strong> · Request the annual total for your intended use after any change in exemptions, assessment or improvements. Budget an adverse case if the new amount is unsettled. Avoid substituting the asking price for the taxable value.</p>' +
      '<p><strong>Insurability</strong> · Give insurers the unit count, leases, occupancy, renovation schedule and both owners’ names. Compare written quotes for the same rebuilding limit, deductibles, rental income loss, liability, water backup and exclusions. Confirm coverage can start at closing.</p>' +
      '<p><strong>Site checks</strong> · Review the flood zone and prior water damage. Most homeowners policies exclude flooding. Get separate pricing where needed. For pre-1978 housing, review lead disclosures and budget for testing before disturbing paint.</p>' +
      '<p class="small">' + links([['NAIC policy guide', 'https://content.naic.org/consumer/homeowners-insurance.htm'],
        ['FEMA flood map', 'https://msc.fema.gov/portal/home'],
        ['Flood coverage', 'https://www.floodsmart.gov/flood-insurance-basics'],
        ['EPA lead guidance', 'https://www.epa.gov/lead/real-estate-disclosures-about-potential-lead-hazards']]) + '</p>' +
      (local ? '<p class="small">Historical context only · ' + local.state + ' averaged $' + local.ho3 +
        ' for owner-occupied HO-3 coverage in 2023. This statewide figure predates current quotes and does not measure duplex or landlord premiums. It never fills a cost field. ' +
        link(['NAIC table 4 (PDF)', 'https://content.naic.org/sites/default/files/publication-hmr-zu-homeowners-report.pdf#page=' + local.pdf]) + '</p>' : '') +
      '<small>Sources reviewed December 14, 2026. External lookups open separately. No address is sent by these links.</small></details>';
  }
  scope.BuildingCostGuide = Object.freeze({html});
})(typeof window === 'undefined' ? globalThis : window);
