WITH scope AS (
 SELECT id, name, takeintoaccount_delay_stat, solve_delay_stat, takeintoaccountdate, priority, date, solvedate, time_to_resolve, time_to_own, sla_waiting_duration,
        waiting_duration, itilcategories_id, slas_id_ttr, status
 FROM glpi_tickets WHERE entities_id=2 AND is_deleted=0 AND date < @cutoff
), history AS (
 SELECT l.items_id, MIN(CASE WHEN COALESCE(NULLIF(l.new_id,0),l.new_value) IN (5,'5') THEN l.date_mod END) first_solved,
 MAX(CASE WHEN COALESCE(NULLIF(l.old_id,0),l.old_value) IN (5,6,'5','6') AND COALESCE(NULLIF(l.new_id,0),l.new_value) IN (1,2,3,4,'1','2','3','4') THEN l.date_mod END) reopened
 FROM glpi_logs l JOIN scope t ON t.id=l.items_id
 WHERE l.itemtype='Ticket' AND l.id_search_option=12 GROUP BY l.items_id
), solutions AS (
 SELECT s.items_id, MIN(s.date_creation) first_solution, MAX(s.status=4) refused
 FROM glpi_itilsolutions s JOIN scope t ON t.id=s.items_id
 WHERE s.itemtype='Ticket' GROUP BY s.items_id
), technicians AS (
 SELECT a.tickets_id, GROUP_CONCAT(DISTINCT COALESCE(NULLIF(TRIM(CONCAT_WS(' ',u.firstname,u.realname)),''),CONCAT('#',u.id))) technicians
 FROM glpi_tickets_users a JOIN scope t ON t.id=a.tickets_id
 JOIN glpi_users u ON u.id=a.users_id WHERE a.type=2 GROUP BY a.tickets_id
), teams AS (
 SELECT a.tickets_id, GROUP_CONCAT(DISTINCT g.name) teams
 FROM glpi_groups_tickets a JOIN scope t ON t.id=a.tickets_id
 JOIN glpi_groups g ON g.id=a.groups_id WHERE a.type=2 GROUP BY a.tickets_id
), survey AS (
 SELECT s.tickets_id, s.satisfaction, s.date_answered,
 ROW_NUMBER() OVER(PARTITION BY s.tickets_id ORDER BY s.date_answered,s.id) rn
 FROM glpi_ticketsatisfactions s JOIN scope t ON t.id=s.tickets_id
 WHERE s.satisfaction BETWEEN 1 AND 5 AND s.date_answered IS NOT NULL
)
SELECT t.id, t.name title, tech.technicians, team.teams,
 t.takeintoaccount_delay_stat start_sec, t.solve_delay_stat solve_sec, t.solvedate last_solution,
 t.takeintoaccountdate started,t.priority,t.date opened,t.time_to_resolve due,t.time_to_own own,
 COALESCE(h.first_solved,s.first_solution,t.solvedate) solved,
 h.reopened,s.refused,t.status,t.slas_id_ttr,
 GREATEST(COALESCE(t.waiting_duration,0),COALESCE(t.sla_waiting_duration,0)) paused,
 c.completename category,v.satisfaction score,v.date_answered answered
FROM scope t LEFT JOIN history h ON h.items_id=t.id
LEFT JOIN solutions s ON s.items_id=t.id
LEFT JOIN technicians tech ON tech.tickets_id=t.id
LEFT JOIN teams team ON team.tickets_id=t.id
LEFT JOIN survey v ON v.tickets_id=t.id AND v.rn=1
LEFT JOIN glpi_itilcategories c ON c.id=t.itilcategories_id
ORDER BY t.id
