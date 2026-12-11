const assert=require('node:assert/strict');const {estimate,fits}=require('../.test/production.js');
assert.equal(estimate('Insulation paper',10,100,2,1000,3).units,2);
assert.equal(estimate('Cell holders',2,15,8,2,1).units,8);
assert.equal(estimate('Insulation tape',10,100,2,1000,3).cost,6);
assert.equal(estimate('Battery enclosures',3,1,1,1,5).cost,15);
assert.equal(estimate('Insulation tape',0,1,1,1,1),null);
assert.equal(fits([70,40,150],[80,50,160],5),true);assert.equal(fits([70,40,150],[80,50,160],6),false);console.log('Production tests passed');
