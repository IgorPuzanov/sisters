// Чат Игра · места. Координаты в единицах сцены (высота 560).
// floor — полоса, где стоят персонажи; surfaces — куда можно ставить вещи;
// seats — места, куда персонажа можно посадить или уложить; occluders — передние части
// мебели, вырезанные из того же фона, чтобы персонаж мог оказаться «за» стойкой или в кровати.
'use strict'
const TOWN_IMG='<image href="img/town.webp" width="1600" height="560" preserveAspectRatio="none"/>'
const ROOM_IMG=y=>`<image href="img/rooms.webp" y="${y}" width="960" height="1120" preserveAspectRatio="none"/>`
const SCENES={
 town:{title:'Зимний район',w:1600,view:{h:560,y:0},bg:()=>TOWN_IMG,snow:true,
  floor:{y0:362,y1:548,x0:40,x1:1560},
  surfaces:[{x0:552,x1:772,y:344,depth:345,name:'gifts'}],
  seats:[
   {kind:'slide',x:1238,y:262,r:80,path:[[1238,262],[1205,282],[1170,312],[1140,340],[1118,372]]},
   {kind:'skate',x:958,y:312,r:110,cx:958,cy:312,rx:85,ry:20},
  ],
  occluders:[],
  hotspots:[
   {act:'go:home',x:100,y:220,w:110,h:120,label:'Дом'},
   {act:'go:cafe',x:330,y:200,w:190,h:140,label:'Кафе'},
   {act:'go:neighbor',x:1400,y:210,w:150,h:130,label:'Домик соседки'},
   {act:'tree',x:560,y:20,w:220,h:270},
   {act:'secret',x:552,y:290,w:220,h:56},
   {act:'snowpile',x:20,y:330,w:80,h:40},
  ],
  items:[{kind:'snowball',x:250,y:500},{kind:'snowball',x:1500,y:520},{kind:'heart',x:820,y:520}],
  residents:[
   {id:'mila',name:'Мила',age:3,hair:0,hairColor:3,eyes:1,outfit:2,x:1010,y:470},
   {id:'varya',name:'Варя',age:2,hair:1,hairColor:8,eyes:2,outfit:3,x:1420,y:440},
  ],
  party:[{x:640,y:470},{x:770,y:492}]},
 home:{title:'Детская',w:960,view:{h:470,y:78},bg:()=>ROOM_IMG(0),wall:true,
  floor:{y0:400,y1:548,x0:40,x1:920},
  surfaces:[
   {x0:282,x1:352,y:284,depth:330,name:'тумбочка'},
   {x0:136,x1:296,y:124,depth:300,name:'полка'},
   {x0:448,x1:602,y:306,depth:320,name:'подоконник'},
   {x0:30,x1:250,y:290,depth:415,name:'кровать'},
  ],
  seats:[{kind:'lie',x:44,y:236,r:130}],
  occluders:[{depth:460,poly:'0,268 70,262 200,262 268,282 286,312 286,470 255,486 0,500'}],
  hotspots:[
   {act:'wardrobe',x:715,y:40,w:225,h:360,label:'Шкаф'},
   {act:'lamp',x:282,y:168,w:72,h:110},
   {act:'wall',x:16,y:105,w:62,h:98},
   {act:'shelf',x:136,y:40,w:160,h:85},
  ],
  items:[{kind:'cushion',x:226,y:290},{kind:'house',x:200,y:124},{kind:'flowers',x:525,y:306},{kind:'lantern',x:318,y:284}],
  party:[{x:430,y:470},{x:560,y:490}]},
 cafe:{title:'Кафе',w:960,view:{h:470,y:78},bg:()=>ROOM_IMG(-560),
  floor:{y0:390,y1:548,x0:40,x1:920},
  surfaces:[
   {x0:6,x1:300,y:312,depth:470,name:'витрина'},
   {x0:300,x1:392,y:262,depth:400,name:'стойка'},
   {x0:735,x1:880,y:290,depth:430,name:'столик'},
   {x0:462,x1:616,y:281,depth:320,name:'подоконник'},
   {x0:715,x1:925,y:182,depth:300,name:'полка'},
  ],
  seats:[{kind:'sit',x:712,y:345,r:75,depth:436},{kind:'sit',x:902,y:345,r:75,depth:436}],
  occluders:[
   {depth:470,poly:'0,312 306,312 306,320 300,500 0,500'},
   {depth:400,poly:'296,262 394,262 394,470 300,470'},
   {depth:430,poly:'730,286 888,286 892,320 838,330 832,430 790,430 784,330 730,318'},
  ],
  hotspots:[
   {act:'pastry',x:10,y:180,w:290,h:130,label:'Витрина'},
   {act:'pastry',x:290,y:170,w:100,h:90},
   {act:'lantern',x:860,y:90,w:70,h:90},
  ],
  items:[{kind:'cocoa',x:770,y:290},{kind:'cupcake',x:845,y:290},{kind:'flowers',x:540,y:281}],
  residents:[{id:'liza',name:'Лиза',age:4,hair:0,hairColor:4,eyes:2,outfit:2,x:160,y:395,stay:true,behind:true}],
  party:[{x:500,y:470},{x:620,y:490}]},
 neighbor:{title:'Домик соседки',w:960,view:{h:470,y:78},bg:()=>`<g style="filter:hue-rotate(95deg) saturate(.8)">${ROOM_IMG(0)}</g>`,
  floor:{y0:400,y1:548,x0:40,x1:920},
  surfaces:[
   {x0:282,x1:352,y:284,depth:330,name:'тумбочка'},
   {x0:136,x1:296,y:124,depth:300,name:'полка'},
   {x0:448,x1:602,y:306,depth:320,name:'подоконник'},
   {x0:30,x1:250,y:290,depth:415,name:'кровать'},
  ],
  seats:[{kind:'lie',x:44,y:236,r:130}],
  occluders:[{depth:460,poly:'0,268 70,262 200,262 268,282 286,312 286,470 255,486 0,500'}],
  hotspots:[{act:'lamp',x:282,y:168,w:72,h:110},{act:'shelf',x:136,y:40,w:160,h:85},{act:'closet',x:715,y:40,w:225,h:360}],
  items:[{kind:'gift_red',x:318,y:284},{kind:'roll',x:520,y:306},{kind:'tree',x:180,y:124}],
  residents:[{id:'anya',name:'Аня',age:3,hair:1,hairColor:6,eyes:1,outfit:1,x:640,y:470}],
  party:[{x:420,y:480},{x:540,y:500}]},
}
// Куда попадают герои, когда входят с улицы, и где появляются на улице при выходе.
const DOOR_SPOT={home:{x:155,y:395},cafe:{x:430,y:400},neighbor:{x:1475,y:395}}
