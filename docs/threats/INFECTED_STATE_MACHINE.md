# Infected state machine

Idle and walk can notice a target; chase can engage or lose sight; strike and stagger must finish or be interrupted by supported damage/death before returning to locomotion. Death is terminal, including a historical record marked dead with inconsistent positive health. Such data is not silently rewritten; neither step nor melee treats the record as viable.
