cmake_minimum_required(VERSION 3.22)
project(VoxelRealmsEngine VERSION 1.5.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

if(MSVC)
    add_compile_options(/W4 /WX /permissive-)
else()
    add_compile_options(-Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion)
endif()

# Header-only C++20 Engine Core (Android NDK ARM64 NEON + Vulkan HDR10+ + Spatial AOI + 128-bit Math)
add_library(voxel_realms_core INTERFACE)
target_include_directories(voxel_realms_core INTERFACE ${CMAKE_CURRENT_SOURCE_DIR}/cpp)
target_compile_features(voxel_realms_core INTERFACE cxx_std_20)

add_executable(voxel_engine_guardrail_test
    cpp/engine_guardrail_test.cpp
)
target_link_libraries(voxel_engine_guardrail_test PRIVATE voxel_realms_core)

add_executable(voxel_engine_full_suite_test
    cpp/engine_full_suite_test.cpp
)
target_link_libraries(voxel_engine_full_suite_test PRIVATE voxel_realms_core)

enable_testing()
add_test(NAME Cpp20EngineGuardrailTest COMMAND voxel_engine_guardrail_test)
add_test(NAME Cpp20EngineFullSuiteTest COMMAND voxel_engine_full_suite_test)
