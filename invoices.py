from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
import json
fm.registerFont(TTFont('D','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
o=json.load(open('dist/order.json'))
for name,status in [('paid','Оплачено'),('offer','Ожидает оплаты')]:
 c=Canvas('dist/assets/'+name+'.pdf')
 def line(x,y,s,n=10):
  c.setFont('D',n)
  c.drawString(x,y,str(s))
 line(32,780,'Учебный счёт № DEMO-853933-2',24)
 line(32,745,'Не для реальной оплаты   /   '+status,14)
 p=o['payer']
 line(32,700,p['name']+'   ИНН '+p['inn']+'   КПП '+p['kpp'])
 line(32,680,p['address']+'   '+p['email'])
 total=0
 for j,i in enumerate(o['items']):
  y=630-49*j
  price=(i['unitPriceKopecks'] or 124000)//100
  amount=i['quantity']*price
  total+=amount
  line(32,y,str(j+1)+'. '+(i['supplierName'] or 'Тройник ПВХ DN160/110, 45° (пример)'))
  line(45,y-16,str(i['quantity'])+' шт. × '+str(price)+' ₽',9)
  line(485,y-16,str(amount)+' ₽')
  c.setStrokeColorRGB(.85,.88,.9)
  c.line(32,y-25,560,y-25)
 line(32,115,'Итого   '+f'{total:,}'.replace(',',' ')+' ₽',18)
 line(32,80,'Цена позиции 10 и статус оплаты условные. Все данные вымышлены.')
 c.save()
