// Чат Игра · предметы. Вырезаны из тех же рисунков мест (tools/make_items.py),
// поэтому вязка, свет и цвет совпадают с миром. Рисунок стоит дном на y=0, по центру x=0.
'use strict'
const ITEMS={
 cocoa:{name:'Какао',food:true,drink:true,w:41,h:45},
 coffee:{name:'Кофе с пенкой',food:true,drink:true,w:44,h:44},
 bottle:{name:'Бутылочка',food:true,drink:true,baby:true,w:32,h:57},
 diaper:{name:'Подгузник',care:true,w:58,h:42},
 cupcake:{name:'Кекс с вишней',food:true,w:37,h:58},
 cupcake_white:{name:'Кекс',food:true,w:40,h:60},
 cake:{name:'Торт',food:true,w:67,h:60},
 tart:{name:'Корзиночка',food:true,w:56,h:47},
 roll:{name:'Рулет',food:true,w:39,h:43},
 snowball:{name:'Снежок',w:32,h:34},
 heart:{name:'Сердечко',w:40,h:34,atlas:true},
 gift_red:{name:'Подарок',w:42,h:53},
 gift_lilac:{name:'Подарок',w:52,h:56},
 house:{name:'Пряничный домик',w:55,h:66},
 lantern:{name:'Фонарик',w:36,h:63},
 tree:{name:'Ёлочка',w:35,h:56},
 flowers:{name:'Цветы',w:43,h:59},
 cushion:{name:'Подушка',w:50,h:45},
}
// Старые виды предметов из прежних сохранений
const ITEM_ALIAS={teddy:'cushion',book:'lantern',bun:'roll',cookie:'roll',ornament:'gift_red',gift:'gift_lilac'}
const FOOD_KINDS=Object.keys(ITEMS).filter(k=>ITEMS[k].food&&!ITEMS[k].baby)
let biteSeq=0
function itemPic(kind){
 const it=ITEMS[kind]
 if(it.atlas)return piece(500,160,244,204,-it.w/2,-it.h,it.w/244,'knit')
 return `<image href="img/items/${kind}.png" x="${-it.w/2}" y="${-it.h}" width="${it.w}" height="${it.h}" preserveAspectRatio="none"/>`
}
function itemSvg(kind,bites=0){
 const it=ITEMS[kind]
 let pic=itemPic(kind)
 if(bites&&!it.drink){
  // откусанные кусочки: круглые «укусы» сверху справа
  const id='bite'+(++biteSeq),r=it.w*.26
  const spots=[[it.w*.32,-it.h*.92],[it.w*.05,-it.h*1.0],[-it.w*.3,-it.h*.9]].slice(0,bites)
  pic=`<mask id="${id}"><rect x="${-it.w}" y="${-it.h*1.5}" width="${it.w*2}" height="${it.h*2}" fill="#fff"/>${spots.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join('')}</mask><g mask="url(#${id})">${pic}</g>`
 }
 return `<g class="it">${pic}</g><rect class="hit" x="${-it.w/2-10}" y="${-it.h-12}" width="${it.w+20}" height="${it.h+22}" fill="transparent"/>`
}
