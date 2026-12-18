<?php
use GlpiPlugin\Upflowreports\Access;
if (!defined('GLPI_ROOT') || !Access::canManage()) {
    http_response_code(403);
    exit;
}
global $CFG_GLPI;
$profiles = Access::options();
$rules = Access::rules();
$esc = static fn($v) => htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$url = $CFG_GLPI['root_doc'] . '/plugins/upflowreports/front/access.php';
$_SESSION['upflowreports_form'] ??= bin2hex(random_bytes(32));
?>
<div class="card m-3"><div class="card-body">
<h2>Relatórios UPFLOW · Controle de acesso</h2>
<p>Quando a sessão inclui a UPFLOW (2), diretamente ou por acesso recursivo, o perfil autorizado pode consultar e exportar a medição apenas dessa entidade.</p>
<div class="alert alert-info">A autorização vale para todos que utilizam o perfil nesta entidade, independentemente do grupo. Prefira um perfil exclusivo da gestão UPFLOW.</div>
<?php if (!$rules): ?>
<p class="alert alert-warning">Nenhum acesso liberado. A regra também vale para administradores.</p>
<?php endif; ?>
<form method="post" action="<?= $esc($url) ?>">
<input type="hidden" name="_glpi_csrf_token" value="<?= $esc(Session::getNewCSRFToken()) ?>">
<input type="hidden" name="uf_token" value="<?= $esc($_SESSION['upflowreports_form']) ?>">
<input type="hidden" name="revision" value="<?= hash('sha256', implode(',', $rules)) ?>">
<table class="table"><thead><tr><th>Perfil ativo</th><th>Ação</th></tr></thead><tbody>
<?php foreach ($rules as $p): ?>
<tr><td><?= $esc(($profiles[$p] ?? 'Perfil inelegível').' (#'.$p.')') ?></td>
<td><button class="btn btn-outline-danger" name="remove" value="<?= $esc($p) ?>" type="submit">Revogar</button></td></tr>
<?php endforeach; ?>
</tbody></table>
<h3>Adicionar autorização</h3>
<div class="row">
<div class="col-md-8"><label for="uf_profile" class="form-label">Perfil a autorizar</label>
<select id="uf_profile" name="profile" class="form-select">
<option value="">Selecione um perfil</option>
<?php foreach ($profiles as $id=>$name): ?>
<?php if (in_array((string) $id, $rules, true)) { continue; } ?>
<option value="<?= (int) $id ?>"><?= $esc($name.' (#'.$id.')') ?></option>
<?php endforeach; ?>
</select></div>
<div class="col-md-2 align-self-end"><button type="submit" class="btn btn-primary" name="add" value="1">Autorizar</button></div>
</div></form>
<p class="mt-3">A lista exibe perfis da interface central com leitura de todos os chamados. A autorização não altera o perfil nem os vínculos do usuário no GLPI.</p>
</div></div>
