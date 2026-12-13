const test=require('node:test'),assert=require('node:assert/strict'),E=require('../docs/award-engine.js'),data=require('../docs/data/award-products.json');
const get=id=>data.products.find(p=>p.id===id),trip={kind:'oneway',segments:2,stops:0,opens:0,cabin:'biz'};
test('retired product cannot quote',()=>assert.equal(E.quote(get('sq_rtw'),trip,'2026-12-13').status,'unavailable'));
test('China Airlines date boundary',()=>{assert.equal(E.quote(get('ci_skyteam'),trip,'2026-12-27').status,'rules_only');assert.equal(E.quote(get('ci_skyteam'),trip,'2026-12-28').status,'unavailable');assert.equal(E.quote(get('ci_skyteam_new'),trip,'2026-12-28').status,'pending')});
test('oneway rules',()=>assert.equal(E.ruleCheck(get('ci_skyteam'),{...trip,segments:4,stops:1}).length,2));
test('unverified cannot produce a price',()=>assert.equal(E.quote({...get('am_multi'),prices:{biz:1}},trip,'2026-12-13').miles,undefined));
test('verified fixed fixture',()=>assert.deepEqual(E.quote({mode:'fixed',status:'verified',rules:{oneway:{maxSegments:3}},prices:{biz:100}},trip,'2026-12-13'),{status:'estimate',miles:100}));
