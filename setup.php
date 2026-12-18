<?php
// plugins/upflowreports/setup.php

require_once __DIR__ . '/inc/autoload.php';
require_once __DIR__ . '/inc/menu.class.php';

if (!defined('PLUGIN_UPFLOWREPORTS_VERSION')) { define('PLUGIN_UPFLOWREPORTS_VERSION', '0.3.0'); }
if (!defined('PLUGIN_UPFLOWREPORTS_MIN_GLPI')) { define('PLUGIN_UPFLOWREPORTS_MIN_GLPI', '11.0.0'); }

function plugin_init_upflowreports(): void
{
    global $PLUGIN_HOOKS;

    $PLUGIN_HOOKS['csrf_compliant']['upflowreports'] = true;

    if (class_exists('Plugin')) {
        Plugin::registerClass('PluginUpflowreportsMenu');
        Plugin::registerClass(\GlpiPlugin\Upflowreports\AccessTab::class, [
            'addtabon' => \Config::class,
        ]);
    }

    $PLUGIN_HOOKS['menu_toadd']['upflowreports'] = [
        'tools' => 'PluginUpflowreportsMenu'
    ];
}

function plugin_version_upflowreports(): array
{
    return [
        'name'           => 'Relatórios UPFLOW',
        'version'        => PLUGIN_UPFLOWREPORTS_VERSION,
        'author'         => 'Mundo ITSM',
        'license'        => 'MIT',
        'homepage'       => '',
        'requirements'   => [
            'glpi' => [
                'min' => PLUGIN_UPFLOWREPORTS_MIN_GLPI,
                'max' => '11.99.99'
            ]
        ]
    ];
}

function plugin_upflowreports_check_prerequisites(): bool
{
    if (defined('GLPI_VERSION') && version_compare(GLPI_VERSION, PLUGIN_UPFLOWREPORTS_MIN_GLPI, '<')) {
        if (method_exists('Plugin', 'messageIncompatible')) {
            Plugin::messageIncompatible('core', PLUGIN_UPFLOWREPORTS_MIN_GLPI);
        }
        return false;
    }

    // No PHPWord, ZipArchive, cURL or composer-installed package is required.
    return true;
}

function plugin_upflowreports_check_config($verbose = false): bool
{
    return true;
}
