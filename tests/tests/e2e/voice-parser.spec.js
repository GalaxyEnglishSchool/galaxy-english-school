import { test, expect } from '@playwright/test';
import { parseAdmissionSpeech, parseDob, parseGradeId, parsePhone } from '../../../src/utils/parseAdmissionSpeech.js';
import { fixSpeechText } from '../../../src/utils/speechVocabulary.js';

// Pure logic, no browser needed: these run in milliseconds.
const NOW = new Date(2026, 11, 21);

test.describe('Spoken admission details: parser', () => {
  test('understands a full sentence with filler words in between', () => {
    const { fields, warnings } = parseAdmissionSpeech(
      'student name is Yash Dilip Kadam, date of birth is 15/06/2018. Then I will say, he is applying for second standard. '
      + "Then I will say his parent or guardian name is Dilip Nagarov Kadam. And its parent's WhatsApp number is 9876543210",
      NOW,
    );
    expect(fields).toEqual({
      name: 'Yash Dilip Kadam',
      dob: '2018-06-15',
      gradeId: 'std2',
      parentName: 'Dilip Nagarov Kadam',
      parentPhone: '9876543210',
    });
    expect(warnings).toEqual([]);
  });

  test('fields can come in any order', () => {
    const { fields } = parseAdmissionSpeech(
      'parent / guardian name is suresh patil, student name anaya patil, dob 5th of march 2019, joining nursery',
      NOW,
    );
    expect(fields).toMatchObject({ name: 'Anaya Patil', parentName: 'Suresh Patil', dob: '2019-03-05', gradeId: 'nursery' });
  });

  test('a later correction wins', () => {
    const { fields } = parseAdmissionSpeech('student name is Yash student name is Yash Dilip Kadam', NOW);
    expect(fields.name).toBe('Yash Dilip Kadam');
  });

  test('text without field names fills nothing and says so', () => {
    const { fields, warnings } = parseAdmissionSpeech('hello hello', NOW);
    expect(fields).toEqual({});
    expect(warnings[0]).toContain('No field names heard');
  });

  test('dates: numeric, month names, 2-digit years, and impossible dates', () => {
    expect(parseDob('15/06/2018', NOW)).toBe('2018-06-15');
    expect(parseDob('15 06 2018', NOW)).toBe('2018-06-15');
    expect(parseDob('15 June 2018', NOW)).toBe('2018-06-15');
    expect(parseDob('June 15th, 2018', NOW)).toBe('2018-06-15');
    expect(parseDob('03-11-18', NOW)).toBe('2018-11-03');
    expect(parseDob('31/02/2018', NOW)).toBe('');
    expect(parseDob('15/06/2090', NOW)).toBe('');
  });

  test('dates: every way people say them', () => {
    const expected = '2002-06-15';
    for (const spoken of [
      '15-6-2002',
      '15/6/2002',
      '15.06.2002',
      '15 6 2002',
      '15062002',
      '2002-06-15',
      '15 slash 6 slash 2002',
      '15 dash 6 dash 2002',
      '15 dot 6 dot 2002',
      '15th of June, 2002',
      '15th June 2002',
      'the 15th of June 2002',
      'June 15th 2002',
      'June 15, 2002',
      '15 Jun 02',
      'fifteen june two thousand two',
      'fifteenth of june two thousand and two',
      'fifteen slash six slash two thousand two',
    ]) {
      expect(parseDob(spoken, NOW), spoken).toBe(expected);
    }
    expect(parseDob('twenty first of march two thousand nineteen', NOW)).toBe('2019-03-21');
    expect(parseDob('thirty first december nineteen ninety nine', NOW)).toBe('1999-12-31');
    expect(parseDob('twenty-second of may twenty twenty', NOW)).toBe('2020-05-22');
    expect(parseDob('1st of January 2015', NOW)).toBe('2015-01-01');
    expect(parseDob('nothing like a date', NOW)).toBe('');
  });

  test('class: standards and kindergarten', () => {
    expect(parseGradeId('second standard')).toBe('std2');
    expect(parseGradeId('2nd')).toBe('std2');
    expect(parseGradeId('class 10')).toBe('std10');
    expect(parseGradeId('junior kg')).toBe('jrkg');
    expect(parseGradeId('sr. k.g.')).toBe('srkg');
    expect(parseGradeId('play group')).toBe('playgroup');
    expect(parseGradeId('banana')).toBe('');
  });

  test('phone: digits, spoken digits, double/triple and +91', () => {
    expect(parsePhone('98765 43210')).toBe('9876543210');
    expect(parsePhone('+91 98765 43210')).toBe('9876543210');
    expect(parsePhone('nine eight double seven six five four three two one')).toBe('9877654321');
  });

  test('commonly misheard words are corrected', () => {
    expect(fixSpeechText('chate english school')).toBe('Galaxy English School');
    expect(fixSpeechText('near sambaji nagar')).toBe('near Sambhajinagar');
    expect(fixSpeechText('whats up number')).toBe('WhatsApp number');
  });
});
