function findMatchingConfiguration(config: DatabaseConfiguration): Record<string, {}> {}

function findMatchingConfigurationWithNested(config: DatabaseConfiguration): Record<string, Record<string, {}>> {}

function findMatchingConfigurationWithPromise(config: DatabaseConfiguration): Promise<{}> {}

function findMatchingConfigurationWithLongName(config: DatabaseConfiguration): {} {}
