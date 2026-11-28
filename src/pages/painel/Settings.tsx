import { AlertTriangle, Copy, RefreshCw, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { QrImage } from '../../components/PixCard'
import { Field, btnGhost, btnPrimary, inputCls } from '../../components/Sheet'
import { copyText, useToast } from '../../components/ui'
import { newId, useStore } from '../../data/store'
import type { Group, PixKeyType } from '../../data/types'
import { brl } from '../../lib/format'
import { pixPayload } from '../../lib/pix'
import { publicLink, supabase } from '../../lib/supabase'
import { PageHeader } from './AdminShell'

export default function Settings() {
  const { db, mode, updateGroup, reset } = useStore()
  const toast = useToast()
  const [g, setG] = useState<Group>(db.group)
  const set = (patch: Partial<Group>) => setG((x) => ({ ...x, ...patch }))
  const dirty = JSON.stringify(g) !== JSON.stringify(db.group)
  const link = publicLink(g.slug, g.publicToken)
  const payload = pixPayload({ key: g.pixKey, keyType: g.pixKeyType, name: g.pixReceiverName || g.name, city: g.pixCity, amountCents: g.priceCents })
  const missing = !g.pixReceiverName || !g.pixCity

  return (
    <div>
      <PageHeader eyebrow="Configurações" title="Ajustes do grupo" />
      <div className="grid gap-8 px-5 md:px-8 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-8">
          <section className="space-y-4">
            <h2 className="text-lg font-bold">Grupo</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nome do grupo">
                <input className={inputCls} value={g.name} onChange={(e) => set({ name: e.target.value })} />
              </Field>
              <Field label="Serviço">
                <input className={inputCls} value={g.service} onChange={(e) => set({ service: e.target.value })} />
              </Field>
              <Field label="Valor mensal (R$)" hint={`Hoje: ${brl(db.group.priceCents)}`}>
                <input
                  className={inputCls}
                  inputMode="decimal"
                  value={(g.priceCents / 100).toFixed(2).replace('.', ',')}
                  onChange={(e) => {
                    const n = Math.round(Number(e.target.value.replace(/\./g, '').replace(',', '.')) * 100)
                    if (!Number.isNaN(n)) set({ priceCents: n })
                  }}
                />
              </Field>
              <Field label="Dia de vencimento">
                <input className={inputCls} type="number" min={1} max={28} value={g.dueDay} onChange={(e) => set({ dueDay: Number(e.target.value) })} />
              </Field>
              <Field label="Ano em que o grupo começou" hint="Usado para contar o Ano 8, Ano 9...">
                <input className={inputCls} type="number" value={g.firstYear} onChange={(e) => set({ firstYear: Number(e.target.value) })} />
              </Field>
              <Field label="Mês de início do ciclo">
                <select className={inputCls} value={g.cycleStartMonth} onChange={(e) => set({ cycleStartMonth: Number(e.target.value) })}>
                  {['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'].map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold">PIX</h2>
            {missing && (
              <div className="flex gap-3 rounded-lg bg-pending/10 p-4 text-sm text-pending">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                Preencha o nome de quem recebe e a cidade. O QR Code funciona sem eles, mas alguns bancos exibem esses dados na hora de pagar.
              </div>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Tipo de chave">
                <select className={inputCls} value={g.pixKeyType} onChange={(e) => set({ pixKeyType: e.target.value as PixKeyType })}>
                  <option value="telefone">Telefone</option>
                  <option value="cpf">CPF</option>
                  <option value="cnpj">CNPJ</option>
                  <option value="email">E-mail</option>
                  <option value="aleatoria">Chave aleatória</option>
                </select>
              </Field>
              <Field label="Chave PIX">
                <input className={inputCls} value={g.pixKey} onChange={(e) => set({ pixKey: e.target.value })} />
              </Field>
              <Field label="Nome de quem recebe">
                <input className={inputCls} placeholder="Como aparece no banco" value={g.pixReceiverName} onChange={(e) => set({ pixReceiverName: e.target.value })} />
              </Field>
              <Field label="Cidade">
                <input className={inputCls} placeholder="Ex.: São Paulo" value={g.pixCity} onChange={(e) => set({ pixCity: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">Link do grupo</h2>
            <p className="text-sm text-muted">Quem tem o link vê a página. Se ele vazar, gere um novo e mande de novo no grupo.</p>
            <div className="flex items-center gap-2 rounded-lg bg-surface shadow-soft p-3">
              <code className="min-w-0 flex-1 truncate text-xs text-muted">{link}</code>
              <button onClick={async () => (await copyText(link)) && toast('Link copiado')} className="grid size-9 shrink-0 place-items-center rounded-full bg-hover" aria-label="Copiar link">
                <Copy size={16} />
              </button>
            </div>
            <button onClick={() => set({ publicToken: newId().replace(/-/g, '').slice(0, 12) })} className={btnGhost}>
              <RefreshCw size={15} /> Gerar novo link
            </button>
          </section>

          {mode === 'remote' && <PasswordSection />}

          <div className="sticky bottom-20 z-20 flex flex-wrap items-center gap-3 rounded-xl bg-white/95 shadow-soft p-3 backdrop-blur md:bottom-4">
            <button
              disabled={!dirty}
              onClick={() => {
                updateGroup(g)
                toast('Ajustes salvos')
              }}
              className={btnPrimary}
            >
              Salvar alterações
            </button>
            {dirty && (
              <button onClick={() => setG(db.group)} className="text-sm font-bold text-muted hover:text-ink">
                Descartar
              </button>
            )}
            {mode === 'local' && <button
              onClick={() => {
                reset()
                toast('Dados de exemplo restaurados')
                setTimeout(() => window.location.reload(), 400)
              }}
              className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-subtle hover:text-ink"
            >
              <RotateCcw size={13} /> Restaurar dados da prévia
            </button>}
          </div>
        </div>

        <aside className="xl:sticky xl:top-6 xl:self-start">
          <div className="rounded-xl bg-surface shadow-soft p-5">
            <p className="text-xs font-bold tracking-wider text-muted uppercase">Prévia do QR Code</p>
            <div className="mt-4 flex justify-center">
              <QrImage payload={payload} size={200} />
            </div>
            <p className="mt-4 text-center text-sm">
              <strong>{brl(g.priceCents)}</strong> para {g.pixReceiverName || g.name}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function PasswordSection() {
  const toast = useToast()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const mismatch = pw2.length > 0 && pw !== pw2
  const ok = pw.length >= 6 && pw === pw2

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">Senha de acesso</h2>
      <p className="text-sm text-muted">Troque a senha que você usa para entrar no painel. Mínimo de 6 caracteres.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nova senha">
          <input className={inputCls} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        <Field label="Repita a nova senha">
          <input className={inputCls} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </Field>
      </div>
      {mismatch && <p className="text-sm text-danger">As senhas não são iguais.</p>}
      <button
        disabled={!ok || busy}
        onClick={async () => {
          setBusy(true)
          const { error } = await supabase!.auth.updateUser({ password: pw })
          setBusy(false)
          if (error) return toast(/weak|short|length/i.test(error.message) ? 'Senha muito fraca, use outra' : 'Não foi possível trocar a senha')
          setPw('')
          setPw2('')
          toast('Senha alterada')
        }}
        className={btnGhost}
      >
        {busy ? 'Salvando...' : 'Trocar senha'}
      </button>
    </section>
  )
}
