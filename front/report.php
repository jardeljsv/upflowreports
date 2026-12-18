<?php
require_once dirname(__DIR__, 3) . '/inc/includes.php';
Session::checkLoginUser();
require_once dirname(__DIR__) . '/inc/autoload.php';
header('Cache-Control: private, no-store');
\GlpiPlugin\Upflowreports\Access::requireReport();
global $DB;
$month = $_GET['month'] ?? date('Y-m');
if (!is_string($month) || !preg_match('/^20[0-9]{2}-(0[1-9]|1[0-2])$/D', $month) || $month > date('Y-m')) {
    http_response_code(400);
    exit;
}
$until = date('Y-m-d H:i:s', min(time(), strtotime($month.'-01 +1 month')));
$sql = file_get_contents(dirname(__DIR__).'/resources/report.sql');
if (!$sql) { throw new RuntimeException('Consulta ausente'); }
$result = $DB->doQuery(str_replace('@cutoff', "'".$until."'", $sql));
if (!$result) { throw new RuntimeException('Falha ao consultar o GLPI'); }
$rows = [];
$calendar = new Calendar();
$calendarReady = $calendar->getFromDB(6);
$asOf = date('Y-m-d H:i:s', strtotime($until) - 1);
while ($row = $DB->fetchAssoc($result)) {
    // Restrict titles and assignments to the rows needed by this extraction.
    $start = $month . '-01 00:00:00';
    $hasEvent = false;
    foreach (['opened', 'due', 'solved', 'answered'] as $field) {
        if ($row[$field] && $row[$field] >= $start && $row[$field] < $until) {
            $hasEvent = true;
            break;
        }
    }
    if (!$hasEvent && ($row['due'] || ($row['solved'] && $row['solved'] < $until))) {
        continue;
    }
    $row['late_sec'] = null;
    // The GLPI deadline already reflects the SLA. Never deduct a pause twice.
    if ($calendarReady && $row['due'] && $row['due'] >= $start && $row['due'] < $until) {
        $stop = $row['solved'] && $row['solved'] < $until ? $row['solved'] : $asOf;
        $row['late_sec'] = $stop > $row['due']
            ? $calendar->getActiveTimeBetween($row['due'], $stop) : 0;
    }
    $rows[] = $row;
}
$json = json_encode([$month, $until, $rows], JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE);
Html::header('Relatórios UPFLOW', $_SERVER['PHP_SELF'], 'tools', 'PluginUpflowreportsMenu');
?>
<div class="card m-3"><div class="card-body">
<h1>UPFLOW · Medição mensal</h1>
<p>SES/DF · Entidade 2 · Contrato 055201/2025-SES/DF</p>
<form method="get" class="d-flex align-items-center gap-2 mb-3">
<label for="ufmonth">Competência</label>
<input type="month" id="ufmonth" name="month" required value="<?= $month ?>" max="<?= date('Y-m') ?>">
<button class="btn btn-primary">Consultar</button></form>
<div class="alert alert-warning">Prévia para homologação. Confira o calendário, as suspensões e o histórico antes de validar. As decisões desta tela duram até recarregar a página. Guarde o Excel para preservar a análise.</div>
<div id="ufreport" data-payload="<?= base64_encode($json) ?>">Preparando relatório…</div>
</div></div>
<script><?php readfile(dirname(__DIR__).'/assets/model.js'); ?></script>
<script><?php readfile(dirname(__DIR__).'/assets/report.js'); ?></script>
<?php Html::footer();
