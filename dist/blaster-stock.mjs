export const BLASTERS=Object.freeze([
 {id:'spark',name:'Spark Popper',price:450,color:'#ffa95a',kind:'Pulse',points:100,desc:'A palm-sized arcade prop with a glowing orange core.'},
 {id:'echo',name:'Echo Beam',price:950,color:'#7de3df',kind:'Light',points:150,desc:'A teal sci-fi prop with a floating light ring.'},
 {id:'nova',name:'Nova Launcher',price:1750,color:'#beabff',kind:'Plasma',points:200,desc:'A violet collector’s prop with twin luminous pods.'}
].map(Object.freeze));
export const blasterById=id=>BLASTERS.find(item=>item.id===id);
