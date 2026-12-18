"""Run the actual authorization SQL against a disposable SQLite schema."""
from pathlib import Path
import sqlite3
root=Path(__file__).resolve().parents[1]
db=sqlite3.connect(':memory:')
db.executescript("""
CREATE TABLE glpi_users(id,is_active,is_deleted);
CREATE TABLE glpi_groups_users(users_id,groups_id);
CREATE TABLE glpi_groups(id,entities_id);
CREATE TABLE glpi_profiles_users(users_id,profiles_id,entities_id,is_recursive);
CREATE TABLE glpi_profiles(id,interface);
CREATE TABLE glpi_profilerights(profiles_id,name,rights);
INSERT INTO glpi_users VALUES (1,1,0),(2,1,0);
INSERT INTO glpi_groups VALUES(3311,2),(20,1),(21,2);
INSERT INTO glpi_groups_users VALUES (1,3311),(2,20);
INSERT INTO glpi_profiles_users VALUES (1,4,2,0),(1,12,0,1),(2,4,2,0);
INSERT INTO glpi_profiles VALUES(4,'central'),(12,'central');
INSERT INTO glpi_profilerights VALUES(4,'ticket',1025),(12,'ticket',1024);
""")
sql=(root/'resources/access.sql').read_text()
def allowed(uid=1,p=4,g=3311):
    return bool(db.execute(sql,dict(uid=uid,profile=p,groups=g,readall=1024,ancestors=0)).fetchone())
assert allowed()
assert allowed(p=12)
assert not allowed(p=9)
assert not allowed(uid=2)
assert not allowed(uid=2,g=20)
assert not allowed(g=21)
for mutation in [
 'DELETE FROM glpi_groups_users WHERE users_id=1',
 'UPDATE glpi_groups SET entities_id=1',
 'UPDATE glpi_users SET is_active=0',
 'UPDATE glpi_users SET is_deleted=1',
 'UPDATE glpi_profiles SET interface="helpdesk"',
 'UPDATE glpi_profiles_users SET entities_id=0,is_recursive=0',
 'UPDATE glpi_profiles_users SET entities_id=1,is_recursive=1',
 'UPDATE glpi_profilerights SET rights=1',
 'DELETE FROM glpi_profiles_users',
]:
    db.execute('SAVEPOINT test')
    db.execute(mutation)
    assert not allowed(),mutation
    db.execute('ROLLBACK TO test')
    db.execute('RELEASE test')
report=(root/'front/report.php').read_text()
assert report.index('Access::requireReport()') < report.index('report.sql') < report.index('doQuery')
assert 'entities_id=2 AND is_deleted=0' in (root/'resources/report.sql').read_text()
print('OK: 15 cenários SQL e verificação estrutural da rota')
