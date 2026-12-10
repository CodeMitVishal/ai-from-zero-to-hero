// Quiz for lessons/eu-cyber-regulations.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'According to this step, how many listed sectors does NIS2 cover?',
    show: 2, step: 2,
    num: 18,
    why: 'NIS2 applies to medium-sized and large organisations in 18 listed sectors, from energy and health to digital services. It regulates organisations, not products.',
  },
  {
    q: 'In this step, which law applies in full to the device maker of the camera?',
    show: 9, step: 9,
    a: 'The Cyber Resilience Act, as the manufacturer',
    wrong: ['The Cybersecurity Act, which requires a certificate', 'Only NIS2, since it is a medium-sized firm', 'None, because the camera uses open source'],
    why: 'The device maker is the manufacturer, so the CRA applies in full. NIS2 may apply too if it is medium-sized or larger, and a certificate is optional.',
  },
  {
    q: 'Why do the exact NIS2 rules, authority and start date depend on the country?',
    step: 3,
    a: 'It is a directive that each state writes into national law',
    wrong: ['It is a regulation that states may opt out of', 'Each sector regulator sets its own version', 'It applies only where a certificate is issued'],
    why: 'A directive binds member states, not companies. Each had to transpose NIS2 by 17 October 2024, and many were late. The CRA and the Cybersecurity Act are regulations and apply directly.',
  },
  {
    q: 'No Cyber Resilience Act obligation applies to manufacturers until 11 December 2027.',
    step: 5,
    a: false,
    why: 'Reporting of actively exploited vulnerabilities and severe incidents has applied since 11 September 2026. Only the remaining duties wait until 11 December 2027.',
  },
  {
    q: 'A company sells a camera containing an unpaid open-source library. Who carries the CRA duties for that library in the product?',
    step: 8,
    a: 'The company that sells the camera, as manufacturer',
    wrong: ['Nobody, since open source is outside the CRA', 'The foundation, with full manufacturer duties', 'The hospital that buys the camera'],
    why: 'Unpaid open-source code is outside the CRA, but a company that puts it into a product it sells carries the full manufacturer duties for it. A foundation steward has only light duties.',
  },
];
