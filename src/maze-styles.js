// Original offline tile atlas. Everything is bundled locally.
export const MAZE_CATEGORIES=[['colors','Culori'],['food','Dulciuri'],['animals','Animale'],['nature','Natură'],['textures','Texturi']];
export const MAZE_PATTERNS=[["donut","Gogoși","food"],["watermelon","Pepene","food"],["popsicle","Înghețată pe băț","food"],["icecream","Cornet","food"],["mochi","Mochi","food"],["maki","Sushi / Maki","food"],["onigiri","Onigiri","food"],["strawberry","Căpșuni","food"],["cherries","Cireșe","food"],["avocado","Avocado","food"],["lemon","Lămâie","food"],["tea","Ceai","food"],["boba","Boba tea","food"],["coffee","Cafea cu spumă","food"],["cupcake","Brioșe","food"],["cookie","Fursecuri","food"],["capybara","Capibara cu portocală","animals"],["alpaca","Alpaca","animals"],["frog","Broscuță cu ciupercă","animals"],["penguin","Pinguini","animals"],["panda","Urși panda","animals"],["corgi","Căței corgi","animals"],["sleepycat","Pisici dormind","animals"],["bee","Albinuțe","animals"],["ladybug","Buburuze","animals"],["bowbunny","Iepuraș cu fundiță","animals"],["moonfox","Vulpiță lunară","animals"],["cloudpup","Cățeluș nor","animals"],["sparkpet","Creatură electrică","animals"],["bubblepet","Biluță roz","animals"],["sleepybear","Urs somnoros","animals"],["jelly","Jeleu zâmbitor","animals"],["droplet","Stropi","animals"],["ghost","Fantome","animals"],["cloud","Norișori","nature"],["rainbow","Curcubeu pastel","nature"],["mushroom","Ciupercuțe","nature"],["star","Stele","nature"],["moon","Semiluni","nature"],["planet","Planete cu inele","nature"],["daisy","Margarete","nature"],["tulip","Lalele","nature"],["sakura","Sakura","nature"],["monstera","Monstera","nature"],["cactus","Cactuși","nature"],["succulent","Suculente","nature"],["butterfly","Fluturi","nature"],["shell","Scoici","nature"],["starfish","Stele de mare","nature"],["gingham","Carouri picnic","textures"],["tartan","Tartan","textures"],["cow","Pete de vacă","textures"],["leopard","Leopard","textures"],["zebra","Zebră","textures"],["wavy","Dungi unduite","textures"],["waves","Valuri japoneze","textures"],["hearts","Inimioare","textures"],["bows","Fundițe","textures"],["sparkles","Sclipici","textures"],["brick","Cărămizi","textures"],["scales","Solzi","textures"],["books","Cărți deschise","textures"],["music","Note muzicale","textures"],["disk","Dischete retro","textures"],["cassette","Casete retro","textures"]].map(([id,name,category],index)=>({id,name,category,index}));
export const MAZE_SWATCHES=['#b9a2ff','#ff8eb2','#ffbb77','#ffe37f','#9ce6b6','#76dce2','#81a9ff','#ffffff','#7856d4','#eb5f77','#34aa91','#345184'];
export const DEFAULT_MAZE_APPEARANCE={mode:'rainbow',color:'#b9a2ff',pattern:'donut'};
export const patternById=id=>MAZE_PATTERNS.find(p=>p.id===id);
export const validColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
export function normalizeMazeAppearance(value){
 const color=validColor(value?.color)?value.color.toLowerCase():DEFAULT_MAZE_APPEARANCE.color;
 const pattern=patternById(value?.pattern)?.id||DEFAULT_MAZE_APPEARANCE.pattern;
 const mode=['rainbow','solid','pattern'].includes(value?.mode)?value.mode:DEFAULT_MAZE_APPEARANCE.mode;
 return {mode,color,pattern};
}
export function patternPosition(id){
 const i=patternById(id)?.index??0;
 return `${(i%8)*100/7}% ${Math.floor(i/8)*100/8}%`;
}
export function appearanceStyle(appearance){
 const a=normalizeMazeAppearance(appearance);
 return `--maze-solid:${a.color};--maze-pattern-pos:${patternPosition(a.pattern)}`;
}
export const appearanceName=a=>a.mode==='pattern'?patternById(a.pattern).name:a.mode==='solid'?a.color.toUpperCase():'Multicolor';
export function hexToRgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
export function rgbToHex(values){
 if(values.length!==3||values.some(v=>String(v).trim()===''||!Number.isInteger(Number(v))||Number(v)<0||Number(v)>255))return null;
 return '#'+values.map(v=>Number(v).toString(16).padStart(2,'0')).join('');
}
