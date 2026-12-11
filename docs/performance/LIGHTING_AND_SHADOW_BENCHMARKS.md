# LIGHTING AND SHADOW BENCHMARKS

Runtime WorldLighting now reuses one daylight value/vector per owning session instead of allocating an object and vector per update. Public pure queries remain independent and normal light/shadow decisions retain the existing values.
