<?php
use GlpiPlugin\Upflowreports\Access;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
require_once dirname(__DIR__, 3) . '/inc/includes.php';
require_once dirname(__DIR__) . '/inc/autoload.php';
Session::checkLoginUser();
if (!Access::canManage()) {
    throw new AccessDeniedHttpException();
}
header('Cache-Control: private, no-store');
global $CFG_GLPI;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // GLPI validates _glpi_csrf_token on POST. Also bind this action to our form.
    if (empty($_SESSION['upflowreports_form']) || !is_string($_POST['uf_token'] ?? null)
        || !hash_equals($_SESSION['upflowreports_form'], $_POST['uf_token'])) {
        throw new AccessDeniedHttpException();
    }
    try {
        Access::change($_POST);
        Session::addMessageAfterRedirect('Permissões da UPFLOW atualizadas.');
    } catch (InvalidArgumentException $e) {
        Session::addMessageAfterRedirect($e->getMessage(), false, ERROR);
    }
    Html::redirect($CFG_GLPI['root_doc'] . '/plugins/upflowreports/front/access.php');
    exit;
}
Html::header('Relatórios UPFLOW', $_SERVER['PHP_SELF'], 'config', 'config');
require dirname(__DIR__) . '/inc/access.form.php';
Html::footer();
