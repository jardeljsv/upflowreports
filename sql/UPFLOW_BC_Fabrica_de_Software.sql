-- MariaDB / GLPI 11. Usar em uma nova sessão no banco do GLPI.
-- SOURCE sem parâmetro apenas consulta. SET @aplicar_bc=1; antes do SOURCE grava uma vez.
SET NAMES utf8mb4;
DELIMITER //
BEGIN NOT ATOMIC
  DECLARE gravar INT DEFAULT 0;
  DECLARE raiz INT DEFAULT 0;
  DECLARE n INT DEFAULT 0;
  DECLARE novos INT DEFAULT 0;
  DECLARE distintos INT DEFAULT 0;
  DECLARE titulo VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Fábrica de Software';
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;
  SET gravar = IF(COALESCE(@aplicar_bc,0)=1,1,0);
  SET @aplicar_bc=0;
  START TRANSACTION;
  SELECT COUNT(*) INTO n FROM information_schema.tables
    WHERE table_schema=DATABASE() AND table_name='glpi_knowbaseitemcategories' AND engine='InnoDB';
  IF n<>1 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Verifique a tabela de categorias da base e o mecanismo InnoDB'; END IF;
  SELECT COUNT(*) INTO n FROM glpi_entities WHERE id=2 AND name LIKE '%UPFLOW%' FOR UPDATE;
  IF n<>1 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Entidade UPFLOW 2 não confirmada'; END IF;
  SELECT COUNT(*), COUNT(DISTINCT name) INTO n, distintos FROM glpi_itilcategories
    WHERE entities_id=2 AND itilcategories_id=361 AND id BETWEEN 362 AND 379 AND level=2 AND is_recursive=0 AND BINARY name=BINARY ELT
    (id-361,'Amplia-SES','RemoveSES','SISCARGOS','SISGP','SISMOV','Robopat','SISFAJ','SISJUD','SAS',
     'Saúde Legal','SISLEITOS','SRTS','SGA','SIGS','SISREF','AgendaDF - Manutenção','Sistemas Legados','Portais') FOR UPDATE;
  IF n<>18 OR distintos<>18 OR (SELECT COUNT(*) FROM glpi_itilcategories WHERE entities_id=2 AND itilcategories_id=361)<>18
    OR NOT EXISTS (SELECT 1 FROM glpi_itilcategories WHERE id=361 AND entities_id=2 AND name='UPFLOW' AND itilcategories_id=0 AND level=1 AND is_recursive=0)
  THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Confira a raiz ITIL 361 e os 18 sistemas da entidade 2'; END IF;
  SET novos=0;
  SELECT COUNT(*),COALESCE(MAX(id),0) INTO n,raiz FROM glpi_knowbaseitemcategories
    WHERE entities_id=2 AND knowbaseitemcategories_id=0 AND name=titulo FOR UPDATE;
  IF n>1 OR EXISTS(SELECT 1 FROM glpi_knowbaseitemcategories WHERE id=raiz AND (is_recursive<>0 OR level<>1 OR NOT (BINARY completename <=> BINARY titulo)))
  THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Raiz duplicada ou com escopo incompatível'; END IF;
  IF EXISTS (
    SELECT 1 FROM glpi_knowbaseitemcategories p
    JOIN glpi_knowbaseitemcategories k ON k.knowbaseitemcategories_id=p.id AND k.entities_id=2
    JOIN glpi_itilcategories s ON s.entities_id=2 AND s.itilcategories_id=361 AND s.name=k.name
    WHERE p.entities_id=2 AND p.knowbaseitemcategories_id=0 AND p.name='Sistemas Corporativos'
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Há sistemas em Sistemas Corporativos. Revise a árvore existente para evitar duplicidade.';
  END IF;
  IF raiz>0 AND EXISTS (
    SELECT 1 FROM glpi_knowbaseitemcategories k LEFT JOIN glpi_itilcategories s
      ON s.entities_id=2 AND s.itilcategories_id=361 AND BINARY s.name=BINARY k.name
    WHERE k.knowbaseitemcategories_id=raiz AND
      (s.id IS NULL OR k.entities_id<>2 OR k.is_recursive<>0 OR k.level<>2
       OR NOT (BINARY k.completename <=> BINARY CONCAT(titulo,' > ',s.name))))
  THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Revise as subcategorias existentes antes de aplicar'; END IF;
  SELECT IF(raiz=0,'CRIAR','MANTER') AS acao,titulo AS categoria;
  SELECT s.id AS itil,s.name AS sistema,IF(k.id IS NULL,'CRIAR','MANTER') AS acao,k.id AS id_base
    FROM glpi_itilcategories s LEFT JOIN glpi_knowbaseitemcategories k
      ON raiz>0 AND k.entities_id=2 AND k.knowbaseitemcategories_id=raiz AND k.name=s.name
    WHERE s.entities_id=2 AND s.itilcategories_id=361 ORDER BY s.id;
  IF gravar=1 THEN
    IF raiz=0 THEN
      INSERT INTO glpi_knowbaseitemcategories
        (entities_id,is_recursive,knowbaseitemcategories_id,name,completename,level,date_creation,date_mod)
        VALUES (2,0,0,titulo,titulo,1,NOW(),NOW());
      SET raiz=LAST_INSERT_ID();
    END IF;
    INSERT INTO glpi_knowbaseitemcategories
      (entities_id,is_recursive,knowbaseitemcategories_id,name,completename,level,ancestors_cache,date_creation,date_mod)
      SELECT 2,0,raiz,s.name,CONCAT(titulo,' > ',s.name),2,JSON_OBJECT(CAST(raiz AS CHAR),CAST(raiz AS UNSIGNED)),NOW(),NOW()
      FROM glpi_itilcategories s LEFT JOIN glpi_knowbaseitemcategories k
        ON k.entities_id=2 AND k.knowbaseitemcategories_id=raiz AND k.name=s.name
      WHERE s.entities_id=2 AND s.itilcategories_id=361 AND k.id IS NULL ORDER BY s.id;
    SET novos=ROW_COUNT();
    SELECT COUNT(*),COUNT(DISTINCT k.name) INTO n,distintos FROM glpi_knowbaseitemcategories k
      JOIN glpi_itilcategories s ON s.name=k.name AND s.entities_id=2 AND s.itilcategories_id=361
      WHERE k.entities_id=2 AND k.knowbaseitemcategories_id=raiz AND k.is_recursive=0 AND k.level=2;
    IF n<>18 OR distintos<>18 OR (SELECT COUNT(*) FROM glpi_knowbaseitemcategories WHERE knowbaseitemcategories_id=raiz)<>18
    THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Estrutura divergente. Operação cancelada'; END IF;
    IF novos>0 THEN UPDATE glpi_knowbaseitemcategories SET sons_cache=NULL WHERE id=raiz AND entities_id=2; END IF;
    COMMIT;
    SELECT 'APLICADO' AS resultado,raiz AS id_raiz,novos AS sistemas_criados,n AS sistemas_validados,n+1 AS total_categorias;
  ELSE
    ROLLBACK;
    SELECT 'SIMULAÇÃO SEM GRAVAÇÃO' AS resultado,18 AS sistemas_validados,19 AS total_previsto;
  END IF;
END//
DELIMITER ;
