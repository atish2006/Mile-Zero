// Layered mesh burger, shared by the character's hand and counter display.
export function makeBurger(T){
 const root=new T.Group();root.name='House cheeseburger';
 const colors=new Map();
 function part(geo,color,x,y,z){
  if(!colors.has(color))colors.set(color,new T.MeshStandardMaterial({color,roughness:.8}));
  const p=new T.Mesh(geo,colors.get(color));p.position.set(x,y,z);root.add(p);return p;
 }
 function disk(color,y,top,bottom,h,n=12){
  return part(new T.CylinderGeometry(top,bottom,h,n),color,0,y,0);
 }
 disk(0xb66b2c,.024,.137,.124,.040);
 disk(0x6d3a2a,.056,.139,.141,.028);
 const cheese=part(new T.BoxGeometry(.194,.012,.194),0xefae43,0,.075,0);cheese.rotation.y=.36;
 disk(0xc85142,.085,.131,.133,.014);
 disk(0x6a963b,.096,.143,.138,.012,11);
 const dome=new T.LatheGeometry([[.0,0],[.145,0],[.143,.021],[.123,.050],[.086,.073],[.040,.085],[0,.088]].map(p=>new T.Vector2(...p)),14);
 part(dome,0xe49a51,0,.102,0);
 const seed=new T.SphereGeometry(1,5,3);
 for(const [x,y,z] of [[-.072,.165,-.04],[.049,.181,.021],[.065,.170,-.052],[-.025,.187,.020],[.014,.184,-.039],[-.068,.167,.049],[.02,.17,.081]]){
  const p=part(seed,0xffe4a8,x,y,z);p.scale.set(.012,.004,.006);p.rotation.y=x*29;
 }
 return root;
}
