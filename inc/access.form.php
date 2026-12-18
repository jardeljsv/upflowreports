<?php
use GlpiPlugin\Upflowreports\Access;
if (!defined('GLPI_ROOT') || !Access::canManage()) {
    http_response_code(403);
    exit;
}
global $CFG_GLPI;
[$profiles, $groups] = Access::options();
$rules = Access::rules();
$esc = static fn($v) => htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$url = $CFG_GLPI['root_doc'] . '/plugins/upflowreports/front/access.php';
$_SESSION['upflowreports_form'] ??= bin2hex(random_bytes(32));
?>
<div class="card m-3"><div class="card-body">
<h2>Relatórios UPFLOW · Controle de acesso</h2>
<p>Entidade 2. O usuário deve estar com o perfil indicado ativo, ter leitura de todos os chamados e pertencer ao grupo da mesma linha. Cada autorização permite consultar a medição completa desta entidade e baixar Word e Excel.</p>
<?php if (!$rules): ?>
<p class="alert alert-warning">Nenhum acesso liberado. A regra também vale para administradores.</p>
<?php endif; ?>
<form method="post" action="<?= $esc($url) ?>">
<input type="hidden" name="_glpi_csrf_token" value="<?= $esc(Session::getNewCSRFToken()) ?>">
<input type="hidden" name="uf_token" value="<?= $esc($_SESSION['upflowreports_form']) ?>">
<input type="hidden" name="revision" value="<?= hash('sha256', implode(',', $rules)) ?>">
<table class="table"><thead><tr><th>Perfil ativo</th><th>Grupo da UPFLOW</th><th>Ação</th></tr></thead><tbody>
<?php foreach ($rules as $pair): [$p,$g] = explode(':',$pair); ?>
<tr><td><?= $esc(($profiles[$p] ?? 'Perfil inelegível').' (#'.$p.')') ?></td>
<td><?= $esc(($groups[$g] ?? 'Grupo indisponível').' (#'.$g.')') ?></td>
<td><button class="btn btn-outline-danger" name="remove" value="<?= $esc($pair) ?>" type="submit">Revogar</button></td></tr>
<?php endforeach; ?>
</tbody></table>
<h3>Adicionar autorização</h3>
<div class="row">
<?php foreach (['profile'=>['Perfil',$profiles], 'group'=>['Grupo',$groups]] as $field=>[$label,$options]): ?>
<div class="col-md-5"><label class="form-label" for="uf_<?= $field ?>"><?= $label ?></label>
<select class="form-select" id="uf_<?= $field ?>" name="<?= $field ?>">
<option value="">Selecione</option>
<?php foreach ($options as $id=>$name): ?>
<option value="<?= (int) $id ?>"><?= $esc($name.' (#'.$id.')') ?></option>
<?php endforeach; ?>
</select></div>
<?php endforeach; ?>
<div class="col-md-2 align-self-end"><button type="submit" class="btn btn-primary" name="add" value="1">Autorizar</button></div>
</div></form>
<p class="mt-3">A lista exibe perfis da interface central com leitura de todos os chamados e grupos cadastrados na entidade 2. A autorização não altera o perfil nem os vínculos do usuário no GLPI.</p>
</div></div>
