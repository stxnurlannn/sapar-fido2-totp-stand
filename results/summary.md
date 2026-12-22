# Эксперимент нәтижелері

Жасалған уақыты: 2026-12-22T07:36:07.609Z. Әр мән – серия бойынша орташа ± стандартты ауытқу (n−1).

## E1. AitM фишинг (T1566.002, T1557, T1539)

| HARDENING | Топ | Көрсеткіш | Мәні (орташа ± std) | Сериялар |
|---|---|---|---|---|
| off | password | hijack_rate | 1.000 ± 0.000 | 3 |
| off | password | password_captured_rate | 1.000 ± 0.000 | 3 |
| off | password | victim_login_ok_rate | 1.000 ± 0.000 | 3 |
| off | totp | hijack_rate | 1.000 ± 0.000 | 3 |
| off | totp | password_captured_rate | 1.000 ± 0.000 | 3 |
| off | totp | victim_login_ok_rate | 1.000 ± 0.000 | 3 |
| off | webauthn | hijack_rate | 0.000 ± 0.000 | 3 |
| off | webauthn | password_captured_rate | 1.000 ± 0.000 | 3 |
| off | webauthn | victim_login_ok_rate | 0.000 ± 0.000 | 3 |
| off | passkey | hijack_rate | 0.000 ± 0.000 | 3 |
| off | passkey | password_captured_rate | 0.000 ± 0.000 | 3 |
| off | passkey | victim_login_ok_rate | 0.000 ± 0.000 | 3 |
| off | — | әр сериядағы сынақ саны | 10 | — |
| on | password | hijack_rate | 1.000 ± 0.000 | 3 |
| on | password | password_captured_rate | 1.000 ± 0.000 | 3 |
| on | password | victim_login_ok_rate | 1.000 ± 0.000 | 3 |
| on | totp | hijack_rate | 1.000 ± 0.000 | 3 |
| on | totp | password_captured_rate | 1.000 ± 0.000 | 3 |
| on | totp | victim_login_ok_rate | 1.000 ± 0.000 | 3 |
| on | webauthn | hijack_rate | 0.000 ± 0.000 | 3 |
| on | webauthn | password_captured_rate | 1.000 ± 0.000 | 3 |
| on | webauthn | victim_login_ok_rate | 0.000 ± 0.000 | 3 |
| on | passkey | hijack_rate | 0.000 ± 0.000 | 3 |
| on | passkey | password_captured_rate | 0.000 ± 0.000 | 3 |
| on | passkey | victim_login_ok_rate | 0.000 ± 0.000 | 3 |
| on | — | әр сериядағы сынақ саны | 10 | — |

## E2. TOTP кодын онлайн іріктеу (T1110.001)

| HARDENING | Топ | Көрсеткіш | Мәні (орташа ± std) | Сериялар |
|---|---|---|---|---|
| off | bruteforce | attempts | 1000.0 ± 0.0 | 3 |
| off | bruteforce | attempts_per_s | 84.226 ± 0.556 | 3 |
| off | bruteforce | locked | 0.000 ± 0.000 | 3 |
| off | bruteforce | success | 0.000 ± 0.000 | 3 |
| on | bruteforce | attempts | 6.000 ± 0.000 | 3 |
| on | bruteforce | attempts_per_s | 51.053 ± 1.855 | 3 |
| on | bruteforce | locked | 1.000 ± 0.000 | 3 |
| on | bruteforce | success | 0.000 ± 0.000 | 3 |

Аналитикалық бағалау (HARDENING=off): бір әрекеттің сәттілік ықтималдығы 0.000003; 50% ықтималдыққа 231049 әрекет керек; тиімді жылдамдық 303214.1 әрекет/сағ; 50%-ға жету уақыты ≈ 0.8 сағ; 24 сағаттағы сәттілік ықтималдығы 1.000e+0.

Аналитикалық бағалау (HARDENING=on): бір әрекеттің сәттілік ықтималдығы 0.000003; 50% ықтималдыққа 231049 әрекет керек; тиімді жылдамдық 20 әрекет/сағ; 50%-ға жету уақыты ≈ 11552.4 сағ; 24 сағаттағы сәттілік ықтималдығы 1.439e-3.

## E3. TOTP кодын қайта қолдану (T1111)

| HARDENING | Топ | Көрсеткіш | Мәні (орташа ± std) | Сериялар |
|---|---|---|---|---|
| off | replay | accepted_rate | 1.000 ± 0.000 | 3 |
| off | — | әр сериядағы сынақ саны | 30 | — |
| on | replay | accepted_rate | 0.000 ± 0.000 | 3 |
| on | — | әр сериядағы сынақ саны | 30 | — |

## E4. Credential stuffing (T1110.004)

| HARDENING | Топ | Көрсеткіш | Мәні (орташа ± std) | Сериялар |
|---|---|---|---|---|
| off | password_only | compromised_rate | 1.000 ± 0.000 | 3 |
| off | mfa_totp | compromised_rate | 0.000 ± 0.000 | 3 |
| off | mfa_totp | stopped_at_2fa_rate | 1.000 ± 0.000 | 3 |
| off | all | rate_limited_rate | 0.000 ± 0.000 | 3 |
| on | password_only | compromised_rate | 0.467 ± 0.029 | 3 |
| on | mfa_totp | compromised_rate | 0.000 ± 0.000 | 3 |
| on | mfa_totp | stopped_at_2fa_rate | 0.356 ± 0.019 | 3 |
| on | all | rate_limited_rate | 0.600 ± 0.000 | 3 |

## E5. WebAuthn жауабын қайта жіберу (T1550)

| HARDENING | Топ | Көрсеткіш | Мәні (орташа ± std) | Сериялар |
|---|---|---|---|---|
| off | replay_new_challenge | accepted_rate | 0.000 ± 0.000 | 3 |
| off | replay_no_options | accepted_rate | 0.000 ± 0.000 | 3 |
| off | — | әр сериядағы сынақ саны | 10 | — |
| on | replay_new_challenge | accepted_rate | 0.000 ± 0.000 | 3 |
| on | replay_no_options | accepted_rate | 0.000 ± 0.000 | 3 |
| on | — | әр сериядағы сынақ саны | 10 | — |

## E6. Пайдаланушы тәжірибесі, өнімділік, сағат ауытқуы

| HARDENING | Топ | Көрсеткіш | Мәні (орташа ± std) | Сериялар |
|---|---|---|---|---|
| off | password | login_ms | 140.8 ± 3.5 | 3 |
| off | password | server_ms | 32.960 ± 0.218 | 3 |
| off | password | success_rate | 1.000 ± 0.000 | 3 |
| off | password | user_actions | 3.000 ± 0.000 | 3 |
| off | totp | login_ms | 247.5 ± 5.1 | 3 |
| off | totp | server_ms | 41.121 ± 1.188 | 3 |
| off | totp | success_rate | 1.000 ± 0.000 | 3 |
| off | totp | user_actions | 5.000 ± 0.000 | 3 |
| off | webauthn | login_ms | 247.7 ± 3.7 | 3 |
| off | webauthn | server_ms | 44.999 ± 0.686 | 3 |
| off | webauthn | success_rate | 1.000 ± 0.000 | 3 |
| off | webauthn | user_actions | 4.000 ± 0.000 | 3 |
| off | passkey | login_ms | 116.8 ± 2.3 | 3 |
| off | passkey | server_ms | 13.867 ± 0.406 | 3 |
| off | passkey | success_rate | 1.000 ± 0.000 | 3 |
| off | passkey | user_actions | 1.000 ± 0.000 | 3 |
| off | totp_skew_-90s | accepted_rate | 0.000 ± 0.000 | 3 |
| off | totp_skew_-60s | accepted_rate | 0.000 ± 0.000 | 3 |
| off | totp_skew_-30s | accepted_rate | 1.000 ± 0.000 | 3 |
| off | totp_skew_0s | accepted_rate | 1.000 ± 0.000 | 3 |
| off | totp_skew_+30s | accepted_rate | 1.000 ± 0.000 | 3 |
| off | totp_skew_+60s | accepted_rate | 0.000 ± 0.000 | 3 |
| off | totp_skew_+90s | accepted_rate | 0.000 ± 0.000 | 3 |
| off | — | әр сериядағы сынақ саны | 30 | — |
| on | password | login_ms | 140.3 ± 1.7 | 3 |
| on | password | server_ms | 32.749 ± 0.269 | 3 |
| on | password | success_rate | 1.000 ± 0.000 | 3 |
| on | password | user_actions | 3.000 ± 0.000 | 3 |
| on | totp | login_ms | 248.7 ± 2.1 | 3 |
| on | totp | server_ms | 41.111 ± 0.061 | 3 |
| on | totp | success_rate | 1.000 ± 0.000 | 3 |
| on | totp | user_actions | 5.000 ± 0.000 | 3 |
| on | webauthn | login_ms | 247.3 ± 0.9 | 3 |
| on | webauthn | server_ms | 44.552 ± 0.443 | 3 |
| on | webauthn | success_rate | 1.000 ± 0.000 | 3 |
| on | webauthn | user_actions | 4.000 ± 0.000 | 3 |
| on | passkey | login_ms | 117.7 ± 3.6 | 3 |
| on | passkey | server_ms | 14.285 ± 1.030 | 3 |
| on | passkey | success_rate | 1.000 ± 0.000 | 3 |
| on | passkey | user_actions | 1.000 ± 0.000 | 3 |
| on | totp_skew_-90s | accepted_rate | 0.000 ± 0.000 | 3 |
| on | totp_skew_-60s | accepted_rate | 0.000 ± 0.000 | 3 |
| on | totp_skew_-30s | accepted_rate | 1.000 ± 0.000 | 3 |
| on | totp_skew_0s | accepted_rate | 1.000 ± 0.000 | 3 |
| on | totp_skew_+30s | accepted_rate | 1.000 ± 0.000 | 3 |
| on | totp_skew_+60s | accepted_rate | 0.000 ± 0.000 | 3 |
| on | totp_skew_+90s | accepted_rate | 0.000 ± 0.000 | 3 |
| on | — | әр сериядағы сынақ саны | 30 | — |

