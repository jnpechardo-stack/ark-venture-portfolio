'use strict';
// Questionnaire wording and score examples, adapted for ARK graduate ventures from the
// Invincible Company scorecard (Osterwalder, Pigneur, Etiemble & Smith, 2020). No venture data belongs in this file.
const CARD = {
  items: {
    SF1: { title: 'Mission fit', text: 'Our venture fits what ARK stands for: food security for families and communities.' },
    SF2: { title: 'ARK approach', text: 'Our venture follows ARK\'s way of working: how members are chosen, coached and co-invest.' },
    SF3: { title: 'Backing', text: 'Our venture has at least one person in ARK, the barangay or the LGU who backs it and can open doors.' },
    OV: { title: 'Size of the prize', text: 'We understand how much income and benefit this venture can bring to member families and the community.' },
    D1: { title: 'Buyers', text: 'We know exactly who our buyers or users are, and what they need and will pay for.' },
    D2: { title: 'What we offer', text: 'When buyers see or taste what we sell, they say yes and buy it.' },
    D3: { title: 'Route to buyers', text: 'We know how our product reaches buyers (market stall, trader, school, Grab, direct), and we have tried that route.' },
    D4: { title: 'Repeat buyers', text: 'Our buyers come back and refer others, and we keep in touch with them.' },
    V1: { title: 'Income', text: 'We know what buyers pay, who pays, and when the money comes in.' },
    V2: { title: 'Costs', text: 'We know what it costs to produce and deliver, and there is profit left for member families.' },
    F1: { title: 'What we need', text: 'We have the land, water, seed, equipment, inputs and money to produce at the size we plan.' },
    F2: { title: 'What we can do', text: 'Our group can do the critical tasks: planting or raising, harvest, quality, record-keeping and selling.' },
    F3: { title: 'Partners', text: 'The partners we need (suppliers, buyers, LGU, schools, Grab, ARK coaches) work with us and want to.' },
    A1: { title: 'Other sellers', text: 'Buyers have a reason to choose us over other sellers of the same thing.' },
    A2: { title: 'Market changes', text: 'Our plan takes into account changes in prices, sellers, buyer habits and rules.' },
    A3: { title: 'Trends', text: 'Our venture is ready for trends that can help or hurt it: weather, food demand, policy, technology.' },
    A4: { title: 'Local conditions', text: 'Our venture still works given roads, power, water, transport, typhoons and price swings where we are.' }
  },
  scale: [
    { n: 0, name: 'None', desc: 'No evidence yet. It is still a plan or a hope.' },
    { n: 2, name: 'Little', desc: 'We heard it or read it once.' },
    { n: 4, name: 'Limited', desc: 'Several sources, but no real sales or commitments yet.' },
    { n: 6, name: 'Strong', desc: 'Real sales, orders or written commitments.' },
    { n: 8, name: 'Very strong', desc: 'Repeated sales or results over several cycles.' },
    { n: 10, name: 'Proven', desc: 'Working for a long time, from many sources. The venture runs.' }
  ],
  lists: {
    types: ['Vegetable production', 'Livestock or poultry', 'Food processing', 'Trading or market link', 'Water or irrigation', 'Other'],
    stages: ['Idea / being set up', 'First harvest or first sales', 'Selling regularly', 'Growing (more buyers, more volume)', 'Running well without ARK help']
  },
  source: 'Adapted from the Invincible Company scorecard (Osterwalder, Pigneur, Etiemble & Smith, 2020).'
};

const GUIDE = {
  items: {
    SF1: { plain: 'Does this venture help families and the community eat well and earn from food?', ex: {
      0: 'We have not talked about how it fits ARK\'s mission.', 2: 'We think it fits, but nobody at ARK has said so.', 4: 'We can say in one line how it helps food security.',
      6: 'Our ARK coach has confirmed it fits the mission.', 8: 'ARK names it in its plans or reports as a graduate venture.', 10: 'ARK holds it up as an example of what graduates can build.' } },
    SF2: { plain: 'Does it follow how ARK works with graduates: who joins, how they are coached, and what they put in?', ex: {
      0: 'We have not checked how ARK runs ventures.', 2: 'We know ARK has a way of working but not the details.', 4: 'We know the steps and which ones apply to us.',
      6: 'We follow ARK\'s steps and our coach has signed off the plan.', 8: 'Members co-invest and the coach checks in on a schedule.', 10: 'We run fully by ARK\'s approach and help coach other groups.' } },
    SF3: { plain: 'Is there someone with influence who helps, such as an ARK leader, the barangay captain or an LGU office?', ex: {
      0: 'Nobody outside the group knows about it.', 2: 'Someone is friendly to it but has not done anything.', 4: 'A barangay or ARK leader said it is a good idea.',
      6: 'A named person agreed to help with introductions, time or a small budget.', 8: 'That person gave time, land, funds or a written commitment.', 10: 'Several leaders back it with funds or staff, and say so in public.' } },
    OV: { plain: 'How big is the prize: extra income per family, how many families, and the benefit to the community? How well do we know it?', ex: {
      0: 'We have not estimated it at all.', 2: 'A guess: "this will help many families."', 4: 'A rough estimate: number of families times the income we hope for.',
      6: 'An estimate checked with members and a few buyers.', 8: 'An estimate from our own sales records, reaching beyond one barangay.', 10: 'Records show large, steady income for many families, and it could grow to other places.' } },
    D1: { plain: 'Do we know who buys, what they need, what bothers them now, and what they would gladly pay for?', ex: {
      0: 'We assume people will buy, but we have not asked anyone.', 2: 'We asked one or two people.', 4: 'We talked to several buyers and wrote down what they need.',
      6: 'We talked to or sold to 10 or more buyers and wrote down their needs.', 8: 'We know our different kinds of buyers and what each wants, from repeated contact.', 10: 'Buyers have stayed with us for months and tell us what to grow or make next.' } },
    D2: { plain: 'When buyers see or taste the product, do they want it?', ex: {
      0: 'No buyer has seen or tried it.', 2: 'One person said it looks good.', 4: 'Several people liked a sample, but nobody bought.',
      6: 'Buyers bought a first batch, or agreed to a regular order.', 8: 'Several batches sold, and buyers say they prefer ours.', 10: 'Buyers keep buying, recommend us, and ask when the next harvest is.' } },
    D3: { plain: 'How does the product get to buyers, and have we done it for real?', ex: {
      0: 'We do not know yet how we will reach buyers.', 2: 'We have an idea, such as the public market, but have not tried it.', 4: 'We visited a market or trader and asked about selling there.',
      6: 'We sold through at least one route and know what it costs.', 8: 'We use more than one route and know which earns the most.', 10: 'Our routes run every week without ARK\'s help.' } },
    D4: { plain: 'Do buyers come back and send others, and do we keep in touch with them?', ex: {
      0: 'We have no buyers yet.', 2: 'We sold once but do not know who bought.', 4: 'We know our buyers but none has ordered again yet.',
      6: 'Several buyers have ordered again, and we keep a list of them.', 8: 'Most sales come from repeat buyers, and some came from referrals.', 10: 'Regular buyers order on a schedule, and we plan harvests around them.' } },
    V1: { plain: 'Do we know the price, who pays, how and when the money comes in?', ex: {
      0: 'We have not set a price.', 2: 'We guessed a price from what others charge.', 4: 'Buyers told us what they would pay, but nobody has paid yet.',
      6: 'We have a set price and real payments from more than one buyer.', 8: 'We have a record of payments over several cycles.', 10: 'Income is steady and predictable from season to season.' } },
    V2: { plain: 'Do we know the cost to produce and deliver, and is profit left for member families?', ex: {
      0: 'We have not counted our costs.', 2: 'We know some costs, such as seed, but not all.', 4: 'We listed our costs, but not from real receipts.',
      6: 'We kept cost records for one full cycle and know the profit per unit.', 8: 'Records over several cycles show a profit every time.', 10: 'We know our costs well, keep cutting them, and families get a steady share.' } },
    F1: { plain: 'Do we have what we need to produce: land, water, seed, tools, inputs and cash?', ex: {
      0: 'We lack most of what we need.', 2: 'We know what we need but have little of it.', 4: 'We have some of it, and a plan for the rest.',
      6: 'Everything needed for the next cycle is in hand.', 8: 'We have what we need for several cycles, including spare cash.', 10: 'We can grow to the next size with what we have or can buy ourselves.' } },
    F2: { plain: 'Can our own people do the key work: grow or raise, harvest, check quality, keep records and sell?', ex: {
      0: 'Nobody in the group has done this work yet.', 2: 'One or two members know how, and only in theory.', 4: 'Members trained for it but have not done a full cycle.',
      6: 'The group completed a full cycle with its own people and records.', 8: 'Several cycles done, and tasks are shared among members.', 10: 'The group runs on its own and trains new members.' } },
    F3: { plain: 'Do the partners we need (suppliers, buyers, LGU, schools, Grab, ARK coaches) work with us?', ex: {
      0: 'We have not approached any partner.', 2: 'We named partners we would like, but have not talked to them.', 4: 'We talked to partners and they are interested.',
      6: 'A partner agreed in writing, or has already bought, supplied or helped.', 8: 'Several partners work with us regularly.', 10: 'Partners depend on us too and the ties last from year to year.' } },
    A1: { plain: 'Next to others selling the same thing, why would buyers choose ours?', ex: {
      0: 'We do not know who else sells the same thing.', 2: 'We know a few other sellers but have not compared.', 4: 'We compared price and quality with other sellers.',
      6: 'Buyers chose us over others for a clear reason (price, freshness, reliability).', 8: 'We keep winning buyers from other sellers over several cycles.', 10: 'We are the seller buyers go to first in our area.' } },
    A2: { plain: 'Have we planned for changes in prices, new sellers, buyer habits or rules?', ex: {
      0: 'We have not thought about it.', 2: 'We know prices go up and down, but have no plan.', 4: 'We listed the changes that could hurt us.',
      6: 'We talked to buyers or traders about these changes and adjusted our plan.', 8: 'We came through a price drop or new rule and kept selling.', 10: 'We track changes regularly and adjust before they hurt us.' } },
    A3: { plain: 'Do trends such as weather, food demand, policy or new tools help or hurt us?', ex: {
      0: 'We have not looked at trends.', 2: 'We heard about a trend once.', 4: 'We listed the trends that matter to us.',
      6: 'We checked a trend with an expert or agency, and our plan adapts to it.', 8: 'We changed what we grow or how we sell because of a trend, and it worked.', 10: 'Trends work in our favour and we use them to grow.' } },
    A4: { plain: 'Does the venture still work given roads, power, water, transport, typhoons and price swings where we are?', ex: {
      0: 'We have not thought about what could go wrong.', 2: 'We know of the risks but have no plan.', 4: 'We have a plan for a bad season, not yet tested.',
      6: 'We came through at least one bad season or disruption, and wrote down what happened.', 8: 'We came through several and recovered quickly each time.', 10: 'The venture keeps going through typhoons and price swings year after year.' } }
  },
  lens: {
    SF: 'Fit with ARK asks whether this is a venture ARK wants to back. It does not move your dot, but it tells ARK how to support you.',
    OV: 'The size of the prize sets how high your dot sits on the map: income and benefit for families and the community.',
    D: 'Do buyers want it? These answers (with Viability, Feasibility and Adaptability) set how far right your dot sits. Score what you can show, not what you hope.',
    V: 'Does the money work? Who pays, how much, and what does it cost?',
    F: 'Can the group produce and deliver it, with the right resources, skills and partners?',
    A: 'Will it last against other sellers, market changes, trends and local conditions?'
  },
  note: 'Illustrations, not targets. Pick the line that is true for you.'
};

// One-line explanations shown under the dropdowns on the venture step. Keys match the option text exactly.
const OPTION_HELP = {
  type: {
    'Vegetable production': 'Growing and selling vegetables, such as from Feed Back gardens.',
    'Livestock or poultry': 'Raising chickens, pigs, goats or other animals for sale.',
    'Food processing': 'Turning produce into products, such as pickles, chips, sauces or dried goods.',
    'Trading or market link': 'Buying from members or farmers and selling on to markets, schools or companies.',
    'Water or irrigation': 'Water catchment, irrigation or water supply that lets members grow food.',
    'Other': 'None of these fits. Explain in the note at the end.'
  },
  stage: {
    'Idea / being set up': 'The group has a plan, and may have started preparing, but has nothing to sell yet.',
    'First harvest or first sales': 'The first harvest or first batch is in, and the first sales have been made.',
    'Selling regularly': 'The group sells every week or every cycle to buyers it knows.',
    'Growing (more buyers, more volume)': 'Sales and production are going up, with new buyers or new places.',
    'Running well without ARK help': 'The group runs the venture on its own; ARK only checks in.'
  }
};
