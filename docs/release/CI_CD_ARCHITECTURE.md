# CI CD ARCHITECTURE

Main-only CI validates source and exact built artifact. Protected production staging and separate human authorization are additional controls, not proof from a merged commit. Do not wire any push-triggered production promotion.
