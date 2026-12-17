// Activities live at a place in a world. Route order remains owned by the Harness.
export const activities={
 walk:{label:'漫游'},work:{label:'办公'},study:{label:'自习'},shop:{label:'试摆'},photo:{label:'照片建景'}
}
export const places={
 garden:{name:'水镜庭院',desk:{name:'池畔桌 01',eye:[-.83,1.23,8.68],look:[-1.03,.62,7.23]},activities:['walk','work','study','shop']},
 market:{name:'面包摊',activities:['walk','shop','photo']},
 bank:{name:'观景台',activities:['walk','photo','shop']}
}
export const offers=id=>places[id].activities.map(k=>activities[k].label).join(' · ')
export const timerText=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
