<?php
namespace GlpiPlugin\Upflowreports;

use Session;
use Ticket;
use Config;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

final class Access
{
    public const CONTEXT = 'plugin:upflowreports';
    public const KEY = 'profile_group_pairs_v1';
    public const ENTITY = 2;

    private static function inScope(): bool
    {
        return (int) Session::getLoginUserID() > 0
            && (int) ($_SESSION['glpiactive_entity'] ?? -1) === self::ENTITY
            && Session::haveAccessToEntity(self::ENTITY);
    }

    public static function canManage(): bool
    {
        return self::inScope() && Session::haveRight('config', UPDATE);
    }

    public static function rules(): array
    {
        $values = Config::getConfigurationValues(self::CONTEXT, [self::KEY]);
        $raw = $values[self::KEY] ?? '';
        if (!is_string($raw) || $raw === '') {
            return [];
        }
        $rules = explode(',', $raw);
        foreach ($rules as $pair) {
            if (!preg_match('/^[1-9][0-9]{0,9}:[1-9][0-9]{0,9}$/D', $pair)) {
                return [];
            }
        }
        return array_values(array_unique($rules));
    }

    public static function canReport(): bool
    {
        global $DB;
        if (!self::inScope() || !Session::haveRight('ticket', Ticket::READALL)) {
            return false;
        }
        $profile = (int) ($_SESSION['glpiactiveprofile']['id'] ?? 0);
        $groups = [];
        foreach (self::rules() as $pair) {
            [$p, $g] = explode(':', $pair);
            if ((int) $p === $profile) {
                $groups[] = (int) $g;
            }
        }
        if (!$groups) {
            return false;
        }
        // Only integer values from the session, GLPI and the validated policy.
        $parents = array_map('intval', getAncestorsOf('glpi_entities', self::ENTITY));
        $sql = file_get_contents(dirname(__DIR__) . '/resources/access.sql');
        if (!$sql) {
            return false;
        }
        $query = strtr($sql, [
            '@uid' => (string) (int) Session::getLoginUserID(),
            '@profile' => (string) $profile,
            '@readall' => (string) Ticket::READALL,
            '@ancestors' => $parents ? implode(',', $parents) : '-1',
            '@groups' => implode(',', $groups),
        ]);
        $res = $DB->doQuery($query);
        return $res && (bool) $DB->fetchAssoc($res);
    }

    public static function requireReport(): void
    {
        if (!self::canReport()) {
            throw new AccessDeniedHttpException();
        }
    }

    public static function options(): array
    {
        global $DB;
        if (!self::canManage()) {
            throw new AccessDeniedHttpException();
        }
        $profiles = $groups = [];
        $res = $DB->doQuery("SELECT p.id,p.name FROM glpi_profiles p
            JOIN glpi_profilerights pr ON pr.profiles_id=p.id
            WHERE p.interface='central' AND pr.name='ticket'
            AND (pr.rights & " . (int) Ticket::READALL . ") <> 0 ORDER BY p.name");
        while ($row = $DB->fetchAssoc($res)) {
            $profiles[(int) $row['id']] = $row['name'];
        }
        foreach ($DB->request(['FROM'=>'glpi_groups','WHERE'=>['entities_id'=>self::ENTITY],
            'SELECT'=>['id','name'],'ORDER'=>['name']]) as $row) {
            $groups[(int) $row['id']] = $row['name'];
        }
        return [$profiles, $groups];
    }

    public static function change(array $input): void
    {
        if (!self::canManage()) {
            throw new AccessDeniedHttpException();
        }
        $rules = self::rules();
        if (($input['revision'] ?? null) !== hash('sha256', implode(',', $rules))) {
            throw new \InvalidArgumentException('A lista mudou. Recarregue a página.');
        }
        if (isset($input['remove']) && is_string($input['remove']) && in_array($input['remove'], $rules, true)) {
            $rules = array_values(array_diff($rules, [$input['remove']]));
        } elseif (($input['add'] ?? '') === '1') {
            [$profiles, $groups] = self::options();
            $p = $input['profile'] ?? null;
            $g = $input['group'] ?? null;
            if (!is_string($p) || !is_string($g) || !isset($profiles[$p], $groups[$g])) {
                throw new \InvalidArgumentException('Escolha um perfil elegível e um grupo da entidade 2.');
            }
            $rules[] = (int) $p . ':' . (int) $g;
            $rules = array_values(array_unique($rules));
        } else {
            throw new \InvalidArgumentException('Operação inválida.');
        }
        Config::setConfigurationValues(self::CONTEXT, [self::KEY => implode(',', $rules)]);
        unset($_SESSION['glpimenu']);
        if (self::rules() !== $rules) {
            throw new \RuntimeException('Não foi possível confirmar a gravação.');
        }
    }
}
