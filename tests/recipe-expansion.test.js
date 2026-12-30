// Run with: node tests/recipe-expansion.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const context={window:{}};
for(const p of ['data/foods.js','data/recipes.js']) vm.runInNewContext(fs.readFileSync(path.join(root,p),'utf8'),context);
const {WIC_RECIPES:recipes,WIC_OPTIONS:options,WIC_FOODS:foods}=context.window;
const additions=recipes.filter(r=>r.id.startsWith('new-'));
assert.equal(recipes.length,130);
assert.equal(additions.length,27);
assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);
assert.equal(new Set(recipes.map(r=>r.title)).size,recipes.length);
for(const r of additions){
  assert.ok(r.title&&r.desc&&r.servings>0&&r.totalTime>=r.time&&r.steps.length>=2,r.id);
  assert.ok(r.meal.every(m=>options.meals.includes(m))&&r.audience.every(a=>options.audiences.includes(a))&&r.equipment.every(e=>options.equipment.includes(e)),r.id);
  const categories=[...new Set(r.ingredients.map(i=>i[1]).filter(Boolean))].sort();
  assert.equal(JSON.stringify([...r.wic].sort()),JSON.stringify(categories),r.id);
  assert.ok(r.wic.every(id=>foods.some(f=>f.id===id)),r.id);
  assert.equal(r.avoid.includes('No dairy'),!r.wic.some(k=>['milk','cheese','yogurt'].includes(k)),r.id);
  assert.equal(r.avoid.includes('No fish'),!r.wic.includes('fish'),r.id);
  assert.equal(r.avoid.includes('No peanut butter'),!r.wic.includes('peanutbutter'),r.id);
  assert.equal(r.avoid.includes('Vegetarian'),!r.id.match(/chicken|turkey|cheeseburger|tuna|salmon/),r.id);
  assert.ok(fs.statSync(path.join(root,r.image)).size>1000,r.image);
}
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const logic=app.slice(app.indexOf('function timeLimit()'),app.indexOf('/* GENERATE RECIPES */'));
const state={foods:new Set(),meal:new Set(),audience:new Set(),avoid:new Set(),equipment:new Set(),time:null,quick:false,pantry:'',moreWic:true};
const {allowed,totalMinutes}=new Function('state',logic+'\nreturn {allowed,totalMinutes};')(state);
for(const r of additions){
  assert.ok(allowed(r),r.id);
  state.foods=new Set([r.wic[0]]);
  assert.ok(allowed(r),r.id);
  state.foods=new Set(['not-a-wic-category']);
  assert.equal(allowed(r),false,r.id);
  state.foods.clear();
}
state.avoid=new Set(['Vegetarian']);
assert.ok(!allowed(additions.find(r=>r.id==='new-chicken-broccoli-rice-bake')));
assert.ok(allowed(additions.find(r=>r.id==='new-lentil-sloppy-joes')));
state.avoid=new Set(['No dairy']);
assert.ok(!allowed(additions.find(r=>r.id==='new-tuna-noodle-casserole')));
assert.ok(allowed(additions.find(r=>r.id==='new-black-bean-burgers')));
state.avoid.clear();
state.time='10 minutes or less';
assert.ok(!allowed(additions.find(r=>r.id==='new-pb-banana-frozen-yogurt')));
assert.ok(allowed(additions.find(r=>r.id==='new-citrus-fruit-salad')));
console.log('PASS: 130 recipes, 27 new recipes, ingredient matching, dietary/equipment tags, time filters and new photos');
