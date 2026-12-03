import org.gradle.api.tasks.Exec

tasks.register<Exec>("assembleDebug") {
    workingDir = rootProject.projectDir
    commandLine("npm", "run", "build")
}

tasks.register<Exec>("lintReportDebug") {
    workingDir = rootProject.projectDir
    commandLine("npm", "run", "lint")
}

tasks.register<Exec>("build") {
    workingDir = rootProject.projectDir
    commandLine("npm", "run", "build")
}
