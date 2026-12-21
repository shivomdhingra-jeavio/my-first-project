import { FormControl } from '@angular/forms';
import { emailFormat, maxLengthAfterTrim, requiredAfterTrim } from './employee-form-validators';

describe('employee-form-validators', () => {
  it('requiredAfterTrim flags blank values only', () => {
    for (const v of ['', '   ', null]) {
      expect(requiredAfterTrim(new FormControl(v))).toEqual({ required: true });
    }
    expect(requiredAfterTrim(new FormControl(' a '))).toBeNull();
  });

  it('maxLengthAfterTrim counts the trimmed length', () => {
    const validator = maxLengthAfterTrim(50);
    expect(validator(new FormControl('a'.repeat(50)))).toBeNull();
    expect(validator(new FormControl('a'.repeat(51)))).toEqual({
      maxlength: { requiredLength: 50, actualLength: 51 },
    });
    expect(validator(new FormControl('  ' + 'a'.repeat(50) + '  '))).toBeNull();
  });

  it('emailFormat leaves blank to required and flags a bad format', () => {
    expect(emailFormat(new FormControl(''))).toBeNull();
    expect(emailFormat(new FormControl('   '))).toBeNull();
    expect(emailFormat(new FormControl('a@b'))).toEqual({ emailFormat: true });
    expect(emailFormat(new FormControl('a.b@example.com'))).toBeNull();
  });
});
