import sqlite3
from pathlib import Path
db=sqlite3.connect(':memory:')
db.row_factory=sqlite3.Row
db.create_function('GREATEST',2,max)
db.create_function('CONCAT_WS',-1,lambda sep,*args:sep.join(x for x in args if x))
db.create_function('CONCAT',-1,lambda *args:''.join(map(str,args)))
db.executescript("""
CREATE TABLE glpi_tickets(id,takeintoaccountdate,priority,date,solvedate,time_to_resolve,time_to_own,sla_waiting_duration,waiting_duration,itilcategories_id,slas_id_ttr,status,entities_id,is_deleted,name,takeintoaccount_delay_stat,solve_delay_stat);
CREATE TABLE glpi_tickets_users(tickets_id,users_id,type);
CREATE TABLE glpi_groups_tickets(tickets_id,groups_id,type);
CREATE TABLE glpi_users(id,firstname,realname);
CREATE TABLE glpi_groups(id,name);
INSERT INTO glpi_users VALUES (1,'Ana','Silva'),(2,'Ivo','Cruz'),(3,'Usuario','Solicitante');
INSERT INTO glpi_groups VALUES(1,'Grupo A'),(2,'Grupo B');
INSERT INTO glpi_tickets_users VALUES (1,1,2),(1,2,2),(1,3,1);
INSERT INTO glpi_groups_tickets VALUES (1,1,2),(1,2,2);
CREATE TABLE glpi_logs(items_id,new_id,new_value,old_id,old_value,date_mod,itemtype,id_search_option);
CREATE TABLE glpi_itilsolutions(items_id,date_creation,status,itemtype);
CREATE TABLE glpi_ticketsatisfactions(id,tickets_id,satisfaction,date_answered);
CREATE TABLE glpi_itilcategories(id,completename);
INSERT INTO glpi_tickets(id,entities_id,is_deleted,date) VALUES(1,2,0,'2026-10-01'),(2,1,0,'2026-10-01'),(3,2,1,'2026-10-01'),(4,2,0,'2026-12-01');
INSERT INTO glpi_logs VALUES(1,NULL,'5',NULL,'2','2026-11-01','Ticket',12),(1,2,'',5,'','2026-12-10','Ticket',12);
INSERT INTO glpi_ticketsatisfactions VALUES(1,1,0,'2026-10-01'),(2,1,4,'2026-11-01'),(3,1,3,'2026-11-02');
""")
sql=(Path(__file__).parents[1]/'resources/report.sql').read_text()
rows=db.execute(sql,{'cutoff':'2026-12-01'}).fetchall()
assert len(rows)==1 and rows[0]['id']==1
assert rows[0]['solved']=='2026-11-01' and rows[0]['reopened']=='2026-12-10'
assert rows[0]['score']==4
assert set(rows[0]['technicians'].split(','))=={'Ana Silva','Ivo Cruz'}
assert set(rows[0]['teams'].split(','))=={'Grupo A','Grupo B'}
print('OK')
