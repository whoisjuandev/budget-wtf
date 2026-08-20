'use client'

import { useEffect, useRef } from 'react'
import { useActionState } from 'react'

import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { login, type AuthResult } from '@/server/auth'

export default function UnlockView({ next = '/dashboard' }: { next?: string }) {
  const router = useRouter()
  const [state, formAction, pending] = useActionState<AuthResult | null, FormData>(login, null)
  const handoff = useRef(next)

  useEffect(() => {
    if (state?.ok) {
      router.replace(handoff.current)
      router.refresh()
    }
  }, [state, router])

  return (
    <div className='relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8'>
      <Card className='z-1 w-full gap-6 py-6 sm:max-w-md'>
        <CardHeader className='gap-3 px-6 text-center'>
          <div className='bg-primary/10 mx-auto flex size-12 items-center justify-center rounded-xl text-2xl'>💰</div>
          <div>
            <CardTitle className='mb-2 text-2xl font-semibold'>Budget WTF</CardTitle>
            <CardDescription className='text-base'>
              Tu mapa para salir de deuda. Ingresá la frase de acceso para abrir tus finanzas.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className='px-6'>
          <form action={formAction} className='flex flex-col gap-4'>
            <div className='flex flex-col gap-2'>
              <Label htmlFor='passphrase'>Frase de acceso</Label>
              <Input id='passphrase' name='passphrase' type='password' autoFocus required placeholder='••••••••' />
            </div>
            {state && !state.ok && <p className='text-destructive text-sm'>{state.error}</p>}
            <Button type='submit' className='w-full' disabled={pending}>
              {pending ? 'Abriendo...' : 'Entrar'}
            </Button>
          </form>
          <p className='text-muted-foreground mt-4 text-center text-sm'>
            Solo vos y tu pareja deberían tener esta frase.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
