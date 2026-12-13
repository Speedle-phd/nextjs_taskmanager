import { fieldErrorClass, hintClass } from '@/components/app/fieldStyles'
import { Input } from '../ui/input'
import { Label } from '../ui/label'

type Props = {
   label: string
   type: string
   name: string
   autoComplete?: string
   defaultValue?: string
   hint?: string
   errors?: string[]
   autoFocus?: boolean
   ref?: React.Ref<HTMLInputElement>
}

/** Labelled input for the auth forms, with its hint and errors linked for screen readers. */
const FormControl = ({ label, type, name, autoComplete, defaultValue, hint, errors, autoFocus, ref }: Props) => {
   const hintId = hint ? `${name}-hint` : undefined
   const errorId = errors?.length ? `${name}-error` : undefined
   return (
      <div className='grid gap-1.5'>
         <Label htmlFor={name}>{label}</Label>
         <Input
            ref={ref}
            id={name}
            name={name}
            type={type}
            autoComplete={autoComplete}
            defaultValue={defaultValue}
            autoFocus={autoFocus}
            aria-invalid={errorId ? true : undefined}
            aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
         />
         {hint ? (
            <p id={hintId} className={hintClass}>
               {hint}
            </p>
         ) : null}
         {errorId ? (
            <p id={errorId} className={fieldErrorClass}>
               {errors!.join(' ')}
            </p>
         ) : null}
      </div>
   )
}

export default FormControl
