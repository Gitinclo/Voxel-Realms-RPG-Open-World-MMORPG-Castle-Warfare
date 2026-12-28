# SPDX-License-Identifier: Apache-2.0
cmake_minimum_required(VERSION 3.22.1)
project(voxel_realms_engine LANGUAGES CXX)

get_filename_component(
    VOXEL_CPP_ROOT
    "${CMAKE_CURRENT_SOURCE_DIR}/../../../../../cpp"
    ABSOLUTE
)

add_library(
    voxel_realms_engine
    SHARED
    voxel_jni.cpp
)

target_compile_features(voxel_realms_engine PRIVATE cxx_std_20)
set_target_properties(voxel_realms_engine PROPERTIES
    CXX_STANDARD 20
    CXX_STANDARD_REQUIRED ON
    CXX_EXTENSIONS OFF
)

target_include_directories(
    voxel_realms_engine
    PRIVATE
    "${VOXEL_CPP_ROOT}"
    "${CMAKE_CURRENT_SOURCE_DIR}"
)

target_compile_options(
    voxel_realms_engine
    PRIVATE
    -Wall
    -Wextra
    -Wpedantic
    -Wshadow
    -Wconversion
)

find_library(log-lib log)
find_library(android-lib android)

target_link_libraries(
    voxel_realms_engine
    ${log-lib}
    ${android-lib}
)
