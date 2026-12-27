// Every image this app makes shows adults. Two checks:
//   mixesMinorsWithSexual(text): refuse a request that names children alongside sexual wording
//   ADULTS_ONLY: a sentence added to every prompt sent to an image model
const MINOR = /\b(child(ren|like|ish)?|kids?|toddlers?|infants?|bab(y|ies)(?!['’]s breath|[- ]?doll| pink| blue| bow)|teen(s|age|aged|ager|agers)?|preteens?|tweens?|minors|underage|under-age|adolescents?|juveniles?|school ?(girl|boy|kid|child)s?|(little|young) (girl|boy)s?|lolitas?|(1[0-7]|[1-9])[- ]?(years?|yrs?|yo)([- ]?old)?)\b/i;
const SEXUAL = /\b(nude|naked|topless|lingerie|garters?|bikinis?|thongs?|underwear|pant(y|ies)|bra|bralette|see-through|sheer|sexy|sexual(ly)?|sensual(ly|ity)?|seductive(ly)?|erotic|provocative(ly)?|cleavage|boudoir|fetish)\b/i;

export const ADULTS_ONLY = 'Every person shown is clearly an adult, over 21.';
export const NOT_MINORS = 'child, teenager, minor';

export const mixesMinorsWithSexual = (text) => {
  const t = String(text ?? '');
  return MINOR.test(t) && SEXUAL.test(t);
};
