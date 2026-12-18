SELECT 1 AS permitted
FROM glpi_users u
JOIN glpi_groups_users gu ON gu.users_id=u.id
JOIN glpi_groups g ON g.id=gu.groups_id AND g.entities_id=2
JOIN glpi_profiles_users pu ON pu.users_id=u.id
JOIN glpi_profiles p ON p.id=pu.profiles_id AND p.interface='central'
JOIN glpi_profilerights pr ON pr.profiles_id=p.id AND pr.name='ticket'
WHERE u.id=@uid AND u.is_active=1 AND u.is_deleted=0
  AND p.id=@profile AND (pr.rights & @readall) = @readall
  AND (pu.entities_id=2 OR (pu.is_recursive=1 AND pu.entities_id IN (@ancestors)))
  AND g.id IN (@groups)
LIMIT 1
