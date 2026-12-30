const $=id=>document.getElementById(id);let selectedCategory='',selectedFoods=new Set(),step=0,page=1;
const pageSize=12;
const featuredRecipeIds=new Set(["egg-bake","oat-bites","smoothie","pita","stew","burritos"]);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cat=id=>categoryData.find(c=>c.id===id);
$('category-list').innerHTML=categoryData.map(c=>'<button class="category" data-cat="'+c.id+'" aria-pressed="false"><img src="'+c.image+'" alt=""><span class="category-copy"><strong>'+esc(c.name)+'</strong><small>'+esc(c.description)+'</small></span></button>').join('');
$('food-list').innerHTML=Object.entries(foods).map(([k,v])=>'<button class="food" data-food="'+k+'" aria-pressed="false">'+esc(v)+'</button>').join('');
function sync(){document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===selectedCategory)));document.querySelectorAll('[data-food]').forEach(b=>b.setAttribute('aria-pressed',String(selectedFoods.has(b.dataset.food))))}
const screens=['landing','categories','foods','results'],stepNames=['','Recipe categories','Your WIC foods','Recipe ideas'];
function go(n,push=true){step=n;$('landing').hidden=n!==0;$('wizard').hidden=n===0;['categories','foods','results'].forEach((id,i)=>$(id).hidden=n!==i+1);$('step-label').textContent='Step '+n+' of 3';$('step-name').textContent=stepNames[n];$('bar').style.width=(n/3*100)+'%';sync();if(n===3){page=1;render()}if(push)history.pushState(null,'','#'+screens[n]);window.scrollTo(0,0);if(n>0)$(screens[n]).querySelector('h2').focus({preventScroll:true})}
function render(){
 const q=$('search').value.trim().toLowerCase();
 const filtered=recipes.filter(r=>(!selectedCategory||r.category===selectedCategory)&&(!selectedFoods.size||r.types.some(t=>selectedFoods.has(t)))&&(!q||[r.title,r.description,...r.ingredients.map(i=>i[0])].join(' ').toLowerCase().includes(q))).sort((a,b)=>categoryData.findIndex(c=>c.id===a.category)-categoryData.findIndex(c=>c.id===b.category));
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
 page=Math.min(page,pages);
 const first=(page-1)*pageSize, shown=filtered.slice(first,first+pageSize);
 $('summary').textContent=[selectedCategory?cat(selectedCategory).name:'All categories',selectedFoods.size?[...selectedFoods].map(t=>foods[t]).join(', '):'All WIC foods'].join(' · ');
 $('count').textContent=filtered.length?'Matching recipes displayed.':'No matching recipes.';
 $('empty').hidden=filtered.length>0;
 $('pagination').hidden=pages<=1;
 $('prev-page').disabled=page<=1;
 $('next-page').disabled=page>=pages;
 $('page-label').textContent='Page '+page+' of '+pages;
 $('recipe-list').innerHTML=shown.map(r=>'<article class="recipe-card"><div class="recipe-body"><span class="recipe-label">'+esc(cat(r.category).name)+'</span><div class="recipe-heading"><h3>'+esc(r.title)+'</h3>'+(featuredRecipeIds.has(r.id)?'<img class="recipe-thumbnail" src="'+cat(r.category).image+'" alt="">':'')+'</div><p>'+esc(r.description)+'</p><div class="meta">'+esc(r.time)+' · '+esc(r.servings)+'</div><div class="tags">'+r.types.map(t=>'<span class="tag">'+esc(foods[t])+'</span>').join('')+'</div><button class="button secondary" data-recipe="'+r.id+'">View recipe</button></div></article>').join('')
}
function changePage(delta){page+=delta;render();window.scrollTo(0,0);$('results').querySelector('h2').focus({preventScroll:true})}
$('prev-page').onclick=()=>changePage(-1);$('next-page').onclick=()=>changePage(1);
function reset(){selectedCategory='';selectedFoods.clear();$('search').value='';page=1;sync()}
$('start').onclick=()=>go(1);$('browse').onclick=()=>{reset();go(3)};$('home').onclick=$('restart').onclick=$('back-home').onclick=()=>{reset();go(0)};$('next-foods').onclick=()=>go(2);$('back-category').onclick=()=>go(1);$('show-recipes').onclick=()=>go(3);$('edit').onclick=()=>go(1);$('back-foods').onclick=()=>go(2);$('clear').onclick=()=>{reset();render()};$('search').oninput=()=>{page=1;render()};
$('category-list').onclick=e=>{const b=e.target.closest('[data-cat]');if(!b)return;selectedCategory=selectedCategory===b.dataset.cat?'':b.dataset.cat;sync()};$('food-list').onclick=e=>{const b=e.target.closest('[data-food]');if(!b)return;let t=b.dataset.food;selectedFoods.has(t)?selectedFoods.delete(t):selectedFoods.add(t);sync()};
$('recipe-list').onclick=e=>{const b=e.target.closest('[data-recipe]');if(!b)return;const r=recipes.find(x=>x.id===b.dataset.recipe);$('detail-content').innerHTML='<span class="eyebrow">'+esc(cat(r.category).name)+'</span><h2 id="recipe-title">'+esc(r.title)+'</h2><div class="meta">'+esc(r.time)+' · '+esc(r.servings)+'</div><h3>Ingredients</h3><ul>'+r.ingredients.map(i=>'<li class="'+(i[1]?'wic-ingredient':'')+'">'+esc(i[0])+'</li>').join('')+'</ul><h3>Directions</h3><ol>'+r.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><p class="note"><strong>Tip:</strong> '+esc(r.tip)+'</p>'+(r.types.includes('fish')?'<p class="fine">For guidance on fish choices while breastfeeding, see <a href="https://www.fda.gov/food/consumers/advice-about-eating-fish" target="_blank" rel="noopener noreferrer">FDA advice about eating fish</a>.</p>':'')+'<p class="fine">Highlighted ingredients represent WIC food groups. Check your benefit package and current approved products.</p><div class="actions"><button class="button primary" onclick="window.print()">Print recipe</button></div>';$('detail').showModal()};$('close').onclick=()=>$('detail').close();$('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});window.addEventListener('popstate',()=>{const n=screens.indexOf(location.hash.slice(1));go(n<0?0:n,false)});go(Math.max(0,screens.indexOf(location.hash.slice(1))),false);
