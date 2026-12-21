import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { isBlank, isValidEmail } from './employee-form-rules';

const textOf = (control: AbstractControl): string =>
  typeof control.value === 'string' ? control.value : '';

export const requiredAfterTrim: ValidatorFn = (control): ValidationErrors | null =>
  isBlank(control.value as string | null) ? { required: true } : null;

export function maxLengthAfterTrim(max: number): ValidatorFn {
  return (control) => {
    const length = textOf(control).trim().length;
    return length > max ? { maxlength: { requiredLength: max, actualLength: length } } : null;
  };
}

export const emailFormat: ValidatorFn = (control): ValidationErrors | null => {
  const value = textOf(control);
  return isBlank(value) || isValidEmail(value) ? null : { emailFormat: true };
};
