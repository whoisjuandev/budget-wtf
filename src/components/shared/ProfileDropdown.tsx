'use client'

// Third-party Imports
import { LogOutIcon } from 'lucide-react'

// Component Imports
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

// Server Imports
import { logout } from '@/server/auth'

const COUPLE = {
  fullName: 'Family Finance',
  initials: 'FF'
}

const ProfileDropdown = () => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='ghost' size='icon' className='relative rounded-full hover:bg-transparent' />}
      >
        <Avatar>
          <AvatarFallback>{COUPLE.initials}</AvatarFallback>
        </Avatar>
        <span className='ring-card absolute right-0 bottom-0 block size-2 rounded-full bg-green-600 ring-2' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-60'>
        <DropdownMenuLabel className='flex items-center gap-4 px-2 py-2.5 font-normal'>
          <div className='relative'>
            <Avatar className='size-10'>
              <AvatarFallback>{COUPLE.initials}</AvatarFallback>
            </Avatar>
          </div>
          <div className='flex flex-1 flex-col items-start'>
            <span className='text-foreground text-base font-semibold'>{COUPLE.fullName}</span>
            <span className='text-muted-foreground text-sm'>Un solo objetivo: cero deuda</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant='destructive' onClick={() => void logout()}>
          <LogOutIcon />
          <span>Cerrar sesión</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default ProfileDropdown
