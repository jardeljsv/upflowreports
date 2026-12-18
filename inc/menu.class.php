<?php

require_once dirname(__DIR__) . '/inc/autoload.php';

if (!class_exists('GlpiPlugin\\Upflowreports\\Menu')) {
    $src = dirname(__DIR__) . '/src/Menu.php';
    if (is_file($src)) {
        require_once $src;
    }
}

class PluginUpflowreportsMenu extends \GlpiPlugin\Upflowreports\Menu
{
}
