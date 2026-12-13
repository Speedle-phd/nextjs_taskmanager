'use client'
import { useEffect, useId, useState } from 'react'
import { toast } from 'react-toastify'
import { errorClass } from '@/components/app/fieldStyles'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'

const ChangeVisibilityPage = () => {
   const id = useId()
   const [visible, setVisible] = useState<boolean | null>(null)
   const [loadFailed, setLoadFailed] = useState(false)
   const [saving, setSaving] = useState(false)

   useEffect(() => {
      fetch('/api/v1/user')
         .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
         .then((data: { visible: boolean | null }) => setVisible(!!data.visible))
         .catch(() => setLoadFailed(true))
   }, [])

   // Saves right away; the switch shows the stored value again if saving fails.
   const onChange = async (next: boolean) => {
      setSaving(true)
      setVisible(next)
      try {
         const res = await fetch('/api/v1/user/visible', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ visible: next }),
         })
         if (!res.ok) throw new Error('Failed to update visibility')
         toast.success(next ? 'Others can now find you' : 'You are hidden from search')
      } catch {
         setVisible(!next)
         toast.error('Could not save. Please try again.')
      } finally {
         setSaving(false)
      }
   }

   if (loadFailed) return <p role='alert' className={errorClass}>Couldn&apos;t load your settings. Reload the page to try again.</p>

   return (
      <div className='flex items-start justify-between gap-6'>
         <div>
            <label htmlFor={id} className='font-medium'>
               Findable by name or email
            </label>
            <p id={`${id}-hint`} className='mt-1 text-sm text-muted-foreground'>
               When on, team leaders can find you by searching. When off, they can only add you with your exact email
               address.
            </p>
         </div>
         {visible === null ? (
            <Skeleton className='h-6 w-11 rounded-full' />
         ) : (
            <Switch
               id={id}
               checked={visible}
               disabled={saving}
               onCheckedChange={onChange}
               aria-describedby={`${id}-hint`}
               className='mt-1'
            />
         )}
      </div>
   )
}

export default ChangeVisibilityPage
