# Character rigging standard

Record metre scale, orientation, bind/rest pose, named joints and exact animation tracks. Validate skin weights, morphs where authored and inverse-bind matrices offline. Clothing attachment must match independent equipment slots and grip/back origins without severe clipping during movement, crouch or equipment switching. Do not infer skeleton or authored animations from a viewer mannequin. Keep collision and authoritative movement independent of presentation root motion, skinning cadence, LOD and material changes.

Adventurer R02 retains source node scales, ordered joints and both distinct inverse-bind arrays. Its adapter uses identity bind to avoid double-transforming the prebound vertex data. Bone-origin sockets have metre-scaled child transforms; weapon grips, fitted clothing and dynamic backpack alignment require independent pose verification. See [integration](../asset-integration/adventurer-r02-integration.md).
