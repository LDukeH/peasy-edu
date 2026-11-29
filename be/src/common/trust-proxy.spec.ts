import { TRUST_PROXY_HOPS_MAC_DINH, docTrustProxyHops } from './trust-proxy.js';

describe('docTrustProxyHops', () => {
  it('không cấu hình hoặc chuỗi rỗng → mặc định', () => {
    expect(docTrustProxyHops(undefined)).toBe(TRUST_PROXY_HOPS_MAC_DINH);
    expect(docTrustProxyHops('  ')).toBe(TRUST_PROXY_HOPS_MAC_DINH);
  });

  it('nhận số nguyên không âm', () => {
    expect(docTrustProxyHops('0')).toBe(0);
    expect(docTrustProxyHops(' 2 ')).toBe(2);
  });

  it('giá trị không hợp lệ → mặc định (không bật trust mọi proxy)', () => {
    expect(docTrustProxyHops('-1')).toBe(TRUST_PROXY_HOPS_MAC_DINH);
    expect(docTrustProxyHops('1.5')).toBe(TRUST_PROXY_HOPS_MAC_DINH);
    expect(docTrustProxyHops('true')).toBe(TRUST_PROXY_HOPS_MAC_DINH);
  });
});
