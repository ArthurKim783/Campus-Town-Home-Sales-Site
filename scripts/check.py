import sqlite3,statistics,collections
db=sqlite3.connect('data/college_town_home_sales.sqlite')
class Median:
 def __init__(self): self.a=[]
 def step(self,x):
  if x!=None:self.a.append(x)
 def finalize(self):return statistics.median(self.a) if self.a else None
db.create_aggregate('med',1,Median)
db.execute("create temp view a as select *, city||', '||state c, sale_price p, substr(sale_date,1,4) y, julianday(contract_date)-julianday(list_date) d from home_sales")
db.execute("create temp view v as select * from a where p between 10000 and 5000000")
for q in [
'c,med(p) from v group by c order by 2 desc limit 1',
'c,avg(p)/med(p)-1,avg(p),max(p) from a group by c order by 2 desc limit 1',
'c,rank() over(order by avg(p) desc) r,rank() over(order by avg(case when p between 10000 and 5000000 then p end) desc) s from a group by c',
"university,med(case when y='2025' then p end)*1.0/med(case when y='2024' then p end)-1 from v group by 1 order by 2 desc",
'university,med(d) from v group by 1 order by 2',
'university,sum(tax_annual_amount)*100.0/sum(p) from v where tax_annual_amount>0 and tax_annual_amount<p*.1 group by 1 order by 2',
'c,med(p),count(*) from v where beds=3 group by 1 order by 2 limit 1',
'c,med(d),count(d) from v where p between 100000 and 400000 and d is not null group by 1 order by 2 limit 3',
"substr(sale_date,6,2),count(*) from a where c='Champaign, IL' and y='2025' group by 1 order by 2 desc limit 1",
"med(miles_to_campus),count(*) from v where university='University of Illinois Urbana-Champaign' and beds>=3 and p<=400000",
"count(*),count(d),med(d),med(ifnull(d,0)) from v"]:
 print(db.execute('select '+q).fetchall())
