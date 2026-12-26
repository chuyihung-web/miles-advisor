const test=require('node:test'),assert=require('node:assert/strict'),E=require('../docs/award-engine.js'),data=require('../docs/data/award-products.json');
const get=id=>data.products.find(p=>p.id===id),trip={kind:'oneway',segments:2,stops:0,opens:0,cabin:'biz'};
test('retired product cannot quote',()=>assert.equal(E.quote(get('sq_rtw'),trip,'2026-12-13').status,'unavailable'));
test('China Airlines date boundary',()=>{assert.equal(E.quote(get('ci_skyteam'),trip,'2026-12-27').status,'rules_only');assert.equal(E.quote(get('ci_skyteam'),trip,'2026-12-28').status,'unavailable');assert.equal(E.quote(get('ci_skyteam_new'),trip,'2026-12-28').status,'rules_only')});
test('oneway rules',()=>assert.equal(E.ruleCheck(get('ci_skyteam'),{...trip,segments:4,stops:1}).length,2));
test('unverified cannot produce a price',()=>assert.equal(E.quote({...get('am_multi'),prices:{biz:1}},trip,'2026-12-13').miles,undefined));
test('verified fixed fixture',()=>assert.deepEqual(E.quote({mode:'fixed',status:'verified',rules:{oneway:{maxSegments:3}},prices:{biz:100}},trip,'2026-12-13'),{status:'estimate',miles:100}));

test('invalid calendar dates cannot quote',()=>{for(const date of ['', '2026-02-30','2026-13-01','2026-2-01',null])assert.equal(E.quote(get('ci_skyteam'),trip,date).status,'invalid')});
test('invalid itinerary counts cannot quote',()=>{for(const t of [{segments:0},{segments:1.5},{stops:-1},{opens:NaN},{opens:0.5}])assert.equal(E.quote(get('ci_skyteam'),{...trip,...t},'2026-12-13').status,'invalid')});

test('new China Airlines return award disallows stopovers',()=>assert.equal(E.ruleCheck(get('ci_skyteam_new'),{...trip,kind:'return',stops:1}).length,1));
test('EVA round-the-world published mileage and limits',()=>{const p=get('br_star_rtw'),t={...trip,kind:'rtw',segments:10,stops:7};for(const [cabin,miles] of Object.entries({eco:180000,biz:325000,first:480000}))assert.deepEqual(E.quote(p,{...t,cabin},'2026-12-14'),{status:'estimate',miles});assert.equal(E.quote(p,{...t,segments:11},'2026-12-14').status,'invalid')});

test('JAL distance chart boundaries and combined stopover limits',()=>{const p=get('jal_oneworld'),t={...trip,kind:'multi',distance:4000};assert.equal(E.quote(p,t,'2026-12-14').miles,48000);assert.equal(E.quote(p,{...t,distance:4001},'2026-12-14').miles,80000);assert.equal(E.quote(p,{...t,distance:50001},'2026-12-14').status,'lookup_required');assert.equal(E.quote(p,{...t,segments:8,stops:7,opens:1},'2026-12-14').status,'invalid')});
test('EVA regional prices require matching route category',()=>{const p=get('br_own_europe'),t={...trip,routeCategory:'europe'};assert.equal(E.quote(p,t,'2026-12-14').miles,75000);assert.equal(E.quote(p,{...t,kind:'return'},'2026-12-14').miles,150000);assert.equal(E.quote(p,{...t,routeCategory:'asia'},'2026-12-14').status,'lookup_required')});
test('Flying Blue never returns a fixed quote',()=>assert.equal(E.quote(get('fb_dynamic'),trip,'2026-12-14').miles,undefined));

test('EVA Asia-Europe economy and business, single and return',()=>{
 const p=get('br_own_europe'),t={...trip,routeCategory:'europe'};
 for(const [cabin,oneway,roundtrip] of [['eco',50000,100000],['biz',75000,150000]]){
  assert.equal(E.quote(p,{...t,cabin,kind:'oneway',segments:1},'2026-12-20').miles,oneway);
  assert.equal(E.quote(p,{...t,cabin,kind:'return',segments:2},'2026-12-20').miles,roundtrip);
 }
});
test('EVA prevents excess longhaul and shorthaul stopovers',()=>{
 assert.equal(E.quote(get('br_own_europe'),{...trip,kind:'return',segments:4,stops:2,routeCategory:'europe'},'2026-12-20').status,'invalid');
 assert.equal(E.quote(get('br_own_europe'),{...trip,kind:'return',segments:4,stops:1,routeCategory:'europe'},'2026-12-20').status,'estimate');
 assert.equal(E.quote(get('br_own_asia'),{...trip,kind:'return',segments:4,stops:1,routeCategory:'asia'},'2026-12-20').status,'invalid');
 assert.equal(E.quote(get('br_own_europe'),{...trip,kind:'return',segments:4,opens:3,routeCategory:'europe'},'2026-12-20').status,'invalid');
});
test('Aeroplan total and direction limits reject invalid counts, never quote unverified price',()=>{
 const p=get('ac_partner');
 for(const t of [{segments:7},{segments:3,stops:2},{kind:'return',segments:13},{kind:'return',segments:5,stops:3}])assert.equal(E.quote(p,{...trip,...t},'2026-12-20').status,'invalid');
 assert.equal(E.quote(p,{...trip,stops:1},'2026-12-20').status,'rules_only');
});
test('CI old versus new stopover rules are enforced as invalid not only notes',()=>{
 const t={...trip,kind:'return',segments:4,stops:1};
 assert.equal(E.quote(get('ci_skyteam'),t,'2026-12-27').status,'rules_only');
 assert.equal(E.quote(get('ci_skyteam_new'),t,'2026-12-28').status,'invalid');
 assert.equal(E.quote(get('ci_skyteam_new'),{...t,stops:0},'2026-12-28').miles,undefined);
});
test('JAL North Asia-Europe chart tier economy and business',()=>{
 const p=get('jal_oneworld'),t={...trip,kind:'multi',distance:6500};
 assert.equal(E.quote(p,{...t,cabin:'eco'},'2026-12-20').miles,40000);
 assert.equal(E.quote(p,{...t,cabin:'biz'},'2026-12-20').miles,80000);
});
test('invalid count combination and unknown trip kind or cabin',()=>{
 const p=get('br_own_europe');
 for(const t of [{segments:1,kind:'return'},{stops:2},{kind:'pizza'},{cabin:'unknown'},{stops:NaN}])assert.equal(E.quote(p,{...trip,...t,routeCategory:'europe'},'2026-12-20').status,'invalid');
});
test('Cathay preview not eligible for premium economy or unverified estimates',()=>{
 const p=get('am_multi');
 assert.equal(E.quote(p,{...trip,cabin:'prem_eco'},'2026-12-20').status,'invalid');
 assert.equal(E.quote(p,{...trip,kind:'multi',segments:7,stops:6},'2026-12-20').status,'invalid');
 assert.equal(E.quote(p,{...trip,kind:'multi',distance:6500},'2026-12-20').miles,undefined);
});

test('RwandAir official entry date and Atlantic example bands',()=>{
 const p=get('ac_rw_atlantic'),t={...trip,routeCategory:'ac_rw_atlantic',distance:1000};
 assert.equal(E.quote(p,t,'2026-12-15').status,'unavailable');
 for(const [distance,eco,biz] of [[1000,7500,12500],[1001,15000,22500],[2000,15000,22500],[2001,30000,40000],[4000,30000,40000],[4001,42500,70000],[6000,42500,70000],[6001,50000,95000]]){
  assert.equal(E.quote(p,{...t,distance,cabin:'eco'},'2026-12-20').miles,eco);
  assert.equal(E.quote(p,{...t,distance,cabin:'biz'},'2026-12-20').miles,biz);
 }
 assert.equal(E.quote(p,{...t,routeCategory:'ac_other_pacific_atlantic'},'2026-12-20').status,'lookup_required');
});
test('Pacific-Atlantic Other Partners are separate from intra-Atlantic bands',()=>{
 const p=get('ac_other_pacific_atlantic'),t={...trip,routeCategory:'ac_other_pacific_atlantic'};
 for(const [distance,eco,biz] of [[2500,25000,47500],[2501,40000,75000],[5001,60000,92500],[7000,60000,92500],[7001,75000,130000]]){
  assert.equal(E.quote(p,{...t,distance,cabin:'eco'},'2026-12-20').miles,eco);
  assert.equal(E.quote(p,{...t,distance,cabin:'biz'},'2026-12-20').miles,biz);
 }
});
test('Aeroplan compliant stopovers add exactly 5,000 and never assume missing facts',()=>{
 const p=get('ac_other_pacific_atlantic'),t={...trip,routeCategory:'ac_other_pacific_atlantic',segments:2,stops:1,distance:6500};
 const quote=extra=>E.quote(p,{...t,...extra},'2026-12-20');
 assert.equal(quote({}).status,'lookup_required');
 assert.equal(quote({stopoverCountry:'JP',stopoverHours:48}).miles,97500);
 for(const country of ['CA','US','CN'])assert.equal(quote({stopoverCountry:country,stopoverHours:48}).status,'invalid');
 for(const hours of [24,1081])assert.equal(quote({stopoverCountry:'JP',stopoverHours:hours}).status,'invalid');
 assert.equal(quote({stopoverCountry:'XX',stopoverHours:48}).status,'lookup_required');
 assert.equal(quote({stopoverCountry:'JP',stopoverHours:48,opens:1}).status,'invalid');
});
