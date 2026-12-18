<?php
namespace GlpiPlugin\Upflowreports;

class AccessTab extends \CommonGLPI
{
    public static function getTypeName($nb = 0)
    {
        return 'Relatórios UPFLOW';
    }

    public function getTabNameForItem(\CommonGLPI $item, $withtemplate = 0)
    {
        return $item instanceof \Config && \Session::haveRight('config', UPDATE)
            ? self::createTabEntry(self::getTypeName(), 0, null, 'ti ti-report') : '';
    }

    public static function displayTabContentForItem(\CommonGLPI $item, $tabnum = 1, $withtemplate = 0)
    {
        if (!($item instanceof \Config) || !\Session::haveRight('config', UPDATE)) {
            return false;
        }
        if (!Access::canManage()) {
            echo '<p class="alert alert-info">Use a UPFLOW (ID 2) ou uma entidade superior com as subentidades incluídas para gerenciar os acessos.</p>';
            return true;
        }
        require dirname(__DIR__) . '/inc/access.form.php';
        return true;
    }
}
