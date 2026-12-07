/** A certificate-style PDF used to stand in for real Library Documents in the demo. */
export interface DemoCertificate {
  readonly heading: string;
  readonly issuer: string;
  readonly lines: readonly string[];
}

export interface DemoCertificateRenderer {
  render(certificate: DemoCertificate): Promise<Uint8Array>;
}
