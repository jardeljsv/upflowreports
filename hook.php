<?php
function plugin_upflowreports_install(): bool { return true; }
function plugin_upflowreports_uninstall(): bool
{
    Config::deleteConfigurationValues('plugin:upflowreports', ['profile_group_pairs_v1']);
    return true;
}
