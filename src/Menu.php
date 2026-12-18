<?php

namespace GlpiPlugin\Upflowreports;

class Menu extends \CommonGLPI
{
    public static function getTypeName($nb = 0)
    {
        return __('Relatórios UPFLOW', 'upflowreports');
    }

    public static function getMenuName()
    {
        return self::getTypeName();
    }

    public static function getMenuContent(): array
    {
        if (!Access::canReport()) {
            return [];
        }
        global $CFG_GLPI;

        $base = ($CFG_GLPI['root_doc'] ?? '') . '/plugins/upflowreports/front';

        return [
            'title' => self::getMenuName(),
            'page'  => $base . '/report.php',
            'icon'  => 'ti ti-file-export'
        ];
    }
}
