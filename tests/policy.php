<?php
// CLI only. Stubs reproduce GLPI session and DB responses without loading GLPI.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('UPDATE', 2);
class Ticket { public const READALL = 1024; }
class Session {
    public static bool $read = true;
    public static function getLoginUserID() { return 1; }
    public static function haveAccessToEntity($id) { return in_array($id, $_SESSION['glpiactiveentities'] ?? []); }
    public static function haveRight($module,$right) { return $module === 'ticket' && self::$read; }
}
class Config {
    public static string $raw = '';
    public static function getConfigurationValues($context,$keys) { return [$keys[0] => self::$raw]; }
}
function getAncestorsOf($table,$id) { return [0]; }
$DB = new class {
    public function doQuery($sql) { return !str_contains($sql, 'glpi_groups') && (str_contains($sql,'p.id=4 ') || str_contains($sql,'p.id=12 ')); }
    public function fetchAssoc($result) { return ['permitted'=>1]; }
};
require dirname(__DIR__).'/src/Access.php';
use GlpiPlugin\Upflowreports\Access;
function verify(bool $outcome): void {
    if (Access::canReport() !== $outcome) { throw new RuntimeException('Decisão inesperada'); }
}
$_SESSION = ['glpiactive_entity'=>2,'glpiactiveentities'=>[2],'glpiactiveprofile'=>['id'=>4]];
verify(false);
Config::$raw='4';
verify(true);
if (Access::canManage()) { throw new RuntimeException('Leitor com permissão administrativa'); }
$_SESSION['glpiactive_entity']=0;
$_SESSION['glpiactiveentities']=[0]; verify(false);
$_SESSION['glpiactiveentities']=[0,1,2]; verify(true);
$_SESSION['glpiactive_entity']='all'; verify(true);
$_SESSION['glpiactive_entity']=1;
$_SESSION['glpiactiveentities']=[1,3]; verify(false);
$_SESSION['glpiactive_entity']=0;
$_SESSION['glpiactiveentities']=['0','2']; verify(true);
$_SESSION['glpiactiveprofile']['id']=12; verify(false);
$_SESSION['glpiactiveprofile']['id']=4;
Config::$raw='4,12'; verify(true);
$_SESSION['glpiactiveprofile']['id']=12; verify(true);
$_SESSION['glpiactiveprofile']['id']=4;
Config::$raw='4:21,12:3311'; verify(false);
Config::$raw='4:3311,malformed'; verify(false);
Config::$raw='4';
Session::$read=false; verify(false);
echo "OK\n";
