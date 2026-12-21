// Erfundenes Mini-Kapitel. IDs beginnen mit test-, damit sie nie mit echten Kapiteln verwechselt werden.
export const logic=()=>({schemaVersion:2,id:'test-kapitel',title:'Test',revision:1,player:'test-held',startScene:'test-raum',
 finish:'test-ende' as string|undefined,flags:['test-ende'],units:[],
 scenes:[{id:'test-raum',name:'Raum',exits:[]}],
 objects:[{id:'test-knopf',name:'Knopf',type:'scenery',scene:'test-raum',answers:{ansehen:'Ein Knopf.'}}],
 dialogues:[{id:'test-satz',speaker:'test-held',text:'Klick.'}],
 rules:[{verb:'drücken',target:'test-knopf',effects:[{type:'flag',flag:'test-ende'},{type:'say',dialogue:'test-satz'}]}]})
export const geometry=()=>({schemaVersion:2,chapter:'test-kapitel',scenes:[{id:'test-raum',background:'assets/raum.png',size:[400,200],
 perspective:[{y:100,pxPerCm:.5},{y:200,pxPerCm:1}],walkable:[[[0,100],[400,100],[400,200],[0,200]]],obstacles:[] as number[][][],
 entries:[{id:'test-start',at:[20,150]}],foreground:[],
 placements:[{object:'test-knopf',hotspot:[[300,50],[320,50],[320,70]],marker:[310,40],stand:[310,150]}]}]})
export const cast=()=>[{schemaVersion:2,id:'test-held',name:'Held',heightCm:150,
 body:{height:100,foot:[50,100],parts:[{image:'assets/koerper.png',box:[0,0,100,100],pivot:[50,50],swing:0}]}}]
