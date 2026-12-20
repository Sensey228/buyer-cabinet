const $ = selector => document.querySelector(selector)
const money = n => (n/100).toLocaleString('ru-RU')+' ₽'
const steps = ['Получена','Подбор','Предложение','Комплектация','Отгрузка']
const titles = ['Заявка получена','Подбираем товары','Предложение готово','Комплектуем заказ','Заказ отгружен']
const tips = [
 'Передали список менеджеру. Следующий шаг – подбор товаров. От вас пока ничего не требуется.',
 'Уточняем цену и срок отгрузки последней позиции. Когда предложение будет готово, проверьте товары. Пока ничего делать не нужно.',
 'Проверьте все товары и сроки. После согласования и подтверждения оплаты начнётся комплектация. Учебный счёт оплачивать нельзя.',
 'Оплата подтверждена. Готовим товары к отгрузке. От вас ничего не требуется.',
 'Все товары переданы в доставку. При получении сверьте комплектность со счётом.'
]
let order, items, stage, filter=0, sum, timer
async function copyText(value) {
 try { await navigator.clipboard.writeText(value) }
 catch { prompt('Скопируйте текст',value);return }
 $('output').textContent='Скопировано'
 clearTimeout(timer)
 timer=setTimeout(()=>$('output').textContent='',1800)
}
function show(html){
 $('#inside').innerHTML=html
 $('dialog').showModal()
}
function details(){
 const p=order.payer
 const lines=[p.name,'ИНН '+p.inn,'КПП '+p.kpp,p.address,p.email]
 show('<h2>Покупатель и плательщик</h2><p>'+lines.join('<br>')+'</p><button class="primary">Скопировать реквизиты</button>')
 $('#inside button').onclick=()=>copyText(lines.join('\n'))
}
function render(){
 stage=$('#stage').selectedIndex
 filter=0
 $('#query').value=''
 items=order.items.map(i=>{
  if(!stage)return {...i,status:'pending'}
  if(stage>=2 && i.status==='pending')return {...i,status:'matched',supplierName:'Тройник ПВХ DN160/110, 45° (пример)',supplierSku:'DEMO-010',unitPriceKopecks:124000,lineTotalKopecks:i.quantity*124000,shippingEta:'3-5 рабочих дней после оплаты'}
  return i
 })
 const ready=items.filter(i=>i.status==='matched')
 sum=ready.reduce((a,i)=>a+i.lineTotalKopecks,0)
 const pdf=stage===1?order.invoice.url:'./assets/'+(stage===2?'offer':'paid')+'.pdf'
 const pay=['Счёт не выставлен','Не оплачено','Ожидает оплаты','Оплачено','Оплачено'][stage]
 $('#summary').innerHTML=`
 <article><div class="bar"><h2>${titles[stage]}</h2><em>${ready.length} из 10 подобрано</em></div>
 <ol>${steps.map((s,i)=>`<li class="${stage>i||stage===4?'done':stage===i?'now':''}"><b>${stage>i||stage===4?'✓':i+1}</b>${s}</li>`).join('')}</ol>
 <aside>${tips[stage]}</aside>
 <button class="link" id="payer">Реквизиты плательщика ↗</button> <button class="link" id="history">История заявки ↗</button></article>
 <article><div class="bar">${stage<2?'Предварительный итог':'Сумма заказа'}<em class="${stage>2?'green':'grey'}">${pay}</em></div>
 <h3>${stage?money(sum):'Цена уточняется'}</h3>
 <small>${stage===1?'За 9 позиций. После подбора десятой сумма может измениться.':stage?'Включены все 10 позиций. Цена последней взята для примера.':'Сумма появится после подбора.'}</small>
 ${stage?`<a class="primary" download href="${pdf}"><svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="M12 2v13m-6-6 6 6 6-6M3 16v5h18v-5"/></svg>Скачать счёт PDF</a><a class="preview" target="_blank" rel="noopener" href="${pdf}">Открыть учебный счёт ↗</a>`:''}</article>`
 $('#payer').onclick=details
 $('#history').onclick=()=>show('<h2>История заявки</h2><p>Условное время для демонстрации</p>'+titles.slice(0,stage+1).reverse().map((v,i)=>'<p>'+['09:00','09:15','11:30','14:00','Через 7 рабочих дней'][stage-i]+' · '+v+'</p>').join(''))
 $('#tabs').innerHTML=['Все 10','Подобрано '+ready.length,'В подборе '+(10-ready.length)].map(s=>'<button>'+s+'</button>').join('')
 Array.from($('#tabs').children).forEach((b,i)=>b.onclick=()=>{filter=i;list()})
 list()
}
function list(){
 Array.from($('#tabs').children).forEach((b,i)=>b.setAttribute('aria-pressed',filter===i))
 const q=$('#query').value.toLowerCase().trim()
 const found=items.filter(i=>(!filter||i.status===(filter===1?'matched':'pending'))&&[i.clientName,...(i.status==='matched'?[i.supplierName,i.supplierSku]:[])].join(' ').toLowerCase().includes(q))
 $('#rows').innerHTML=found.length?`<div class="row head"><span>Ваша заявка</span><span>Предложение поставщика</span><span>Кол-во</span><span>Цена за ед.</span><span>Сумма</span><span>Отгрузка после оплаты</span></div>`+found.map(i=>{
 const ok=i.status==='matched'
 return `<div class="row ${ok?'':'wait'}"><div data-title="Ваша заявка"><strong>${String(i.id).padStart(2,'0')}</strong>${i.clientName}</div>
 <div data-title="Предложение поставщика">${ok?i.supplierName+'<small>'+i.supplierSku+'</small>':'<em>Ожидает подбора</em>'}</div>
 <div data-title="Количество">${i.quantity} ${i.unit}</div>
 <div data-title="Цена за ед.">${ok?money(i.unitPriceKopecks):'Уточняется'}</div>
 <div data-title="Сумма">${ok?money(i.lineTotalKopecks):'Не учтено'}</div>
 <div data-title="Отгрузка после оплаты">${ok?stage===4?'Отгружено':i.shippingEta.replace(' после оплаты','').replace('-','–'):'Уточняется'}</div></div>`
 }).join(''):'<p>Нет подходящих позиций. <button class="link">Сбросить фильтры</button></p>'
 if(!found.length)$('#rows button').onclick=render
 $('#total').textContent=stage?'Итого по всей заявке ('+(stage===1?'9 из 10':'10 из 10')+')   '+money(sum):'Цены пока не определены'
}
fetch('./order.json').then(r=>r.json()).then(data=>{
 order=data
 $('#stage').onchange=render
 $('#query').oninput=list
 $('#copy').onclick=()=>copyText(order.number)
 $('#profile').onclick=details
 render()
}).catch(()=>$('#summary').innerHTML='<p>Не удалось загрузить заявку. <a href="./">Повторить</a></p>')
