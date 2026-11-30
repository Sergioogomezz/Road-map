import { ChevronRight, Download, Lock, RotateCcw, Trash, Wind } from 'lucide-react'
import type { AccentName, ThemePref } from '../../domain/types'
import { navigate } from '../../hooks/useHashRoute'
import { Screen } from '../../layout/Screen'
import { bridge } from '../../platform/bridge'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { dayKey } from '../../lib/time'
import { cn } from '../../lib/cn'
import { MOD } from '../../lib/platform'
import { Button } from '../../ui/Button'
import { Kbd } from '../../ui/Kbd'
import { Segmented } from '../../ui/Segmented'
import { Switch } from '../../ui/Switch'
import { requestDisableCommitment } from '../actions'

const ACCENTS: { value: AccentName; label: string; swatch: string }[] = [
  { value: 'mint', label: 'Menta', swatch: '#74d98d' },
  { value: 'slate', label: 'Pizarra', swatch: '#8fa8ca' },
  { value: 'indigo', label: 'Índigo', swatch: '#a5a7f0' },
]

/** Ajustes en grupos, como en iOS. */
export function SettingsView() {
  const prefs = useApp((s) => s.prefs)
  const setPrefs = useApp((s) => s.setPrefs)
  const rules = useApp((s) => s.breathRules)
  const toast = useUI((s) => s.toast)
  const locked = prefs.commitmentMode
  const activeRules = rules.filter((r) => r.enabled).length

  return (
    <Screen className="max-w-[760px]">
      <Group title="Respiros">
        <Row title="Respiros antes de entrar" description="Una pausa de unos segundos antes de abrir lo que distrae.">
          <Switch checked={prefs.breathsEnabled} onChange={(v) => setPrefs({ breathsEnabled: v })} label="Respiros antes de entrar" />
        </Row>
        <button type="button" onClick={() => navigate('respiros')} className="block w-full text-left">
          <Row title="Configurar respiros" description={`${activeRules} apps con respiro`} icon={<Wind size={20} className="text-good" />}>
            <ChevronRight size={22} className="text-fg-3" />
          </Row>
        </button>
      </Group>

      <Group title="Compromiso">
        <Row
          title="Modo compromiso"
          description={`Para cancelar un bloqueo o desactivar una rutina tendrás que esperar ${prefs.cooldownSeconds} s y escribir una frase.`}
          icon={<Lock size={18} className={prefs.commitmentMode ? 'text-bad-text' : 'text-fg-3'} />}
        >
          <Switch
            checked={prefs.commitmentMode}
            label="Modo compromiso"
            onChange={(v) => {
              if (v) {
                setPrefs({ commitmentMode: true })
                toast({ tone: 'focus', title: 'Modo compromiso activado', body: 'Saltarte un bloqueo pedirá una pausa y una frase.' })
              } else requestDisableCommitment()
            }}
          />
        </Row>
        <div className="space-y-4 px-5 py-4">
          <label className="block">
            <span className="text-[15px] font-semibold">Frase de confirmación</span>
            <input
              className="field mt-2"
              value={prefs.commitmentPhrase}
              disabled={locked}
              maxLength={80}
              onChange={(e) => setPrefs({ commitmentPhrase: e.target.value })}
            />
          </label>
          <div>
            <p className="text-[15px] font-semibold">Pausa de enfriamiento</p>
            <Segmented
              ariaLabel="Pausa de enfriamiento"
              className={cn('mt-2', locked && 'pointer-events-none opacity-50')}
              value={prefs.cooldownSeconds}
              onChange={(v) => setPrefs({ cooldownSeconds: v })}
              options={[
                { value: 30, label: '30 s' },
                { value: 60, label: '60 s' },
                { value: 120, label: '2 min' },
              ]}
            />
          </div>
          {locked && <p className="text-[13px] text-fg-3">Con el modo compromiso activo, la frase y la pausa no se pueden cambiar. Así no hay atajos.</p>}
        </div>
      </Group>

      <Group title="Apariencia">
        <Row title="Tema" description="Oscuro por defecto, como el resto de tus apps de noche.">
          <Segmented
            ariaLabel="Tema"
            size="sm"
            value={prefs.theme}
            onChange={(v: ThemePref) => setPrefs({ theme: v })}
            options={[
              { value: 'dark', label: 'Oscuro' },
              { value: 'light', label: 'Claro' },
              { value: 'system', label: 'Sistema' },
            ]}
          />
        </Row>
        <Row title="Color de acento" description="Para los detalles de la interfaz.">
          <div role="radiogroup" aria-label="Color de acento" className="flex gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                type="button"
                role="radio"
                aria-checked={prefs.accent === a.value}
                aria-label={a.label}
                title={a.label}
                onClick={() => setPrefs({ accent: a.value })}
                className={cn('grid h-9 w-9 place-items-center rounded-full transition', prefs.accent === a.value ? 'ring-2 ring-fg ring-offset-2 ring-offset-[var(--card)]' : 'hover:scale-105')}
              >
                <span className="h-7 w-7 rounded-full" style={{ background: a.swatch }} />
              </button>
            ))}
          </div>
        </Row>
      </Group>

      <Group title="Estadísticas">
        <Row title="Tiempo por distracción evitada" description="Base para estimar el tiempo que recuperas.">
          <Segmented
            ariaLabel="Minutos por distracción evitada"
            size="sm"
            value={prefs.minutesPerAvoided}
            onChange={(v) => setPrefs({ minutesPerAvoided: v })}
            options={[5, 8, 10, 15].map((m) => ({ value: m, label: `${m} min` }))}
          />
        </Row>
        <Row title="Cuenta atrás en la barra de menú" description="El tiempo que queda junto al icono mientras dura un bloqueo.">
          <Switch checked={prefs.menuBarCountdown} label="Cuenta atrás en la barra de menú" onChange={(v) => setPrefs({ menuBarCountdown: v })} />
        </Row>
      </Group>

      <Group title="Atajos de teclado">
        <dl className="grid gap-x-8 gap-y-2.5 px-5 py-4 text-[15px] sm:grid-cols-2">
          {[
            [`${MOD} K`, 'Lanzador rápido'],
            ['↩', 'Repetir el último bloqueo (en el lanzador)'],
            ['N', 'Bloqueo rápido'],
            ['1 · 2', 'Inicio y Rutina'],
            ['Esc', 'Volver a lo tuyo en un respiro'],
          ].map(([keys, label]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <dt className="text-fg-2">{label}</dt>
              <dd>
                <Kbd>{keys}</Kbd>
              </dd>
            </div>
          ))}
        </dl>
      </Group>

      <Group title="Tus datos">
        <DataRows />
      </Group>
    </Screen>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 first:mt-2">
      <h2 className="mb-2 px-5 text-[16px] font-semibold text-fg-2">{title}</h2>
      <div className="surface divide-y divide-line overflow-hidden rounded-[26px]">{children}</div>
    </section>
  )
}

function Row({ title, description, children, icon }: { title: string; description?: string; children?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
      <div className="min-w-0 max-w-[48ch] flex-1">
        <p className="flex items-center gap-2 text-[18px] font-semibold">
          {icon}
          {title}
        </p>
        {description && <p className="mt-0.5 text-[14px] leading-snug text-fg-2">{description}</p>}
      </div>
      {children}
    </div>
  )
}

function DataRows() {
  const askConfirm = useUI((s) => s.askConfirm)
  const toast = useUI((s) => s.toast)
  const resetDemo = useApp((s) => s.resetDemo)
  const clearAll = useApp((s) => s.clearAll)

  const exportData = async () => {
    const s = useApp.getState()
    const data = {
      exportedAt: new Date().toISOString(),
      targets: s.targets,
      usage: s.usage,
      breathRules: s.breathRules,
      sessions: s.sessions,
      templates: s.templates,
      routines: s.routines,
      challenge: s.challenge,
      logs: s.logs,
      prefs: s.prefs,
      profile: s.profile,
    }
    const url = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`
    const result = await bridge.saveFile(`aliento-datos-${dayKey(Date.now())}.json`, url)
    if (result === 'saved' || result === 'downloaded') toast({ tone: 'success', title: 'Datos exportados', body: 'Un archivo JSON con todo tu historial.' })
    else if (result === 'failed') toast({ tone: 'warning', title: 'No se pudo exportar' })
  }

  return (
    <div className="px-5 py-5">
      <p className="text-[15px] leading-relaxed text-fg-2">Todo se guarda en local, en este Mac. aliento no tiene cuentas ni envía nada a ningún servidor.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button icon={Download} onClick={exportData}>
          Exportar (JSON)
        </Button>
        <Button
          icon={RotateCcw}
          onClick={() =>
            askConfirm({
              variant: 'simple',
              title: '¿Restaurar los datos de ejemplo?',
              body: 'Se reemplaza todo lo que hay ahora por el historial de ejemplo. Se mantienen el tema y el color.',
              confirmLabel: 'Restaurar',
              cancelLabel: 'Cancelar',
              onConfirm: () => {
                resetDemo()
                toast({ title: 'Datos de ejemplo restaurados' })
              },
            })
          }
        >
          Datos de ejemplo
        </Button>
        <Button
          variant="danger"
          icon={Trash}
          onClick={() =>
            askConfirm({
              variant: 'simple',
              title: '¿Borrar todo y empezar de cero?',
              body: 'Se eliminan tus respiros, rutinas, bloqueos, uso y estadísticas. El reto empezará hoy.',
              confirmLabel: 'Borrar todo',
              cancelLabel: 'Cancelar',
              onConfirm: () => {
                clearAll()
                toast({ title: 'Empiezas de cero', body: 'Crea tu primera rutina cuando quieras.' })
              },
            })
          }
        >
          Borrar todo
        </Button>
      </div>
    </div>
  )
}
